# System Design Playground — Especificación del MVP

**Estado:** aprobada por Laura Sarmiento (2026-12-09), con las correcciones puntuales de aprobación aplicadas.
**Fuente:** `SYSTEM_DESIGN_PLAYGROUND_BRIEF.md` + grilling de discovery (decisiones confirmadas).
**Vocabulario:** ver `GLOSSARY.md`. **Decisiones de arquitectura:** ver `docs/adr/`.

---

## 1. Contexto y visión

Herramienta web didáctica para construir arquitecturas visuales y simular tráfico, capacidad, latencia, caché y fallos. El MVP enseña saturación y colas mediante un escenario guiado; el sandbox libre es parte permanente de la visión (fase 2). No es un editor de diagramas convencional ni una plataforma de monitorización: la diferencia es poder modificar un sistema y observar las consecuencias. Los modelos son didácticos, nunca mediciones reales.

## 2. Objetivos de aprendizaje (primer escenario)

Al terminar, la persona debe poder explicar:

1. La diferencia entre demanda, capacidad, concurrencia y throughput.
2. Por qué se forman las colas y cómo afectan a la latencia.
3. Cómo identificar el cuello de botella de un sistema.
4. Por qué aumentar la capacidad de un componente no necesariamente mejora el rendimiento global.
5. Qué ocurre cuando se alcanza el límite de una cola.
6. La diferencia entre peticiones completadas, rechazadas y pendientes.

Todo modelo mostrado debe poder explicarse y validarse sin depender de IA.

## 3. Personas

- **Inicial:** estudiantes y desarrolladores junior que conocen aplicaciones web y APIs (saben qué son API, BD, HTTP, peticiones) pero no teoría de colas. Laura es la primera usuaria.
- **Secundario:** profesionales que exploran ejemplos didácticos y evaluadores técnicos que quieren entender las decisiones del proyecto.

## 4. No objetivos / fuera de alcance del MVP

Editor de topología, sandbox, caché, fallos, modelo bloqueante/backpressure, timeouts, reintentos, prioridades, drop-head, backend, cuentas, autenticación, almacenamiento remoto, importación de escenarios, marketplace, monetización, IA generativa, colaboración en tiempo real, simulación de protocolos a nivel de paquetes.

## 5. Modelo de simulación

### 5.1 Tiempo y eventos

- Simulación de eventos discretos en **tiempo simulado** (unidades canónicas: ms; tasas en req/s; capacidad en peticiones). La UI solo formatea.
- El motor no depende de la interfaz, del DOM, de las animaciones ni del reloj real.
- **Orden total de eventos** por la tupla `(tiempo, prioridad de tipo, número de secuencia)`, con finalizaciones de servicio antes que llegadas y secuencia monotónica (ADR-0001).
- El **registro de eventos** es la fuente de verdad de la visualización. Las métricas se derivan del comportamiento del motor, nunca de la animación.

### 5.2 Topología del primer escenario

Cliente (generador de tráfico) → API → Base de datos.

- El **cliente** es un generador puro: sin cola, sin capacidad, sin servidores.
- La **API** y la **BD** son nodos de recurso con la misma abstracción y parámetros independientes.
- **Modelo no bloqueante** (ADR-0003): al terminar su procesamiento en la API, la petición libera la unidad de la API y pasa a la BD. La respuesta de la BD cierra la petición; la API no vuelve a procesarla.
- Tiempo de tránsito API↔BD = 0 (mismo instante simulado, evento encadenado con secuencia posterior). No es un parámetro en el MVP.

### 5.3 Nodo de recurso

Cada nodo tiene: cola limitada, **C servidores concurrentes** (unidades abstractas de procesamiento, no necesariamente máquinas), tiempo de servicio y capacidad total **K**.

- La **capacidad teórica** se deriva de la concurrencia y del tiempo medio de servicio: `1000 · C / E[S]` req/s cuando `E[S]` se expresa en ms (dimensiones: peticiones / tiempo de servicio). No es un parámetro independiente.
- `K` incluye peticiones en procesamiento y en espera: la espera máxima es `K − C`. Se admite `K = C` (cola cero).
- **Admisión (FIFO, drop-tail):** si hay una unidad libre, la petición empieza su servicio; si todas están ocupadas y hay espacio, entra al final de la cola; al liberarse una unidad se atiende a la más antigua; si el nodo está lleno (`K`), la petición entrante se rechaza. Las admitidas nunca se descartan ni se reordenan.
- Una petición rechazada **no se reintenta** automáticamente.
- Los rechazos se registran con nodo, instante y motivo, y se distinguen los de la API de los de la BD. Una petición rechazada en la BD pudo haber consumido recursos de la API antes.
- Cada petición se contabiliza **una única vez** en su estado terminal global: completada o rechazada.

### 5.4 Aleatoriedad

- Llegadas al cliente: **Poisson** (intervalos exponenciales con tasa λ).
- Tiempo de servicio de cada recurso: **exponencial** con media E[S] propia del nodo.
- **PRNG del motor**: un algoritmo conocido, pequeño y documentado, implementado dentro del motor (p. ej. Mulberry32); nunca se diseña un generador propio desde cero. Es independiente de `Math.random` y de la interfaz.
- **Estrategia de flujos:** una secuencia pseudoaleatoria independiente por fuente (llegadas, servicio de la API, servicio de la BD), con semilla derivada de la semilla de la ejecución y de un hash estable del nombre de la fuente. La derivación se documenta y se cubre con tests de reproducibilidad. Misma semilla + mismos parámetros ⇒ mismo registro; con parámetros distintos no se garantiza recibir las mismas muestras.
- **Muestreo seguro en los extremos:** `u` se toma en el intervalo abierto (0,1), de modo que la exponencial es siempre estrictamente positiva y no aparecen eventos de duración cero accidentales. Muestreo exponencial por transformada inversa: `t = −media · ln(1 − u)`.
- El consumo de números aleatorios sigue el orden determinista de eventos.
- Los tests pueden **inyectar secuencias temporales deterministas** en lugar del PRNG.
- La semilla es visible, editable y forma parte de los resultados exportados.

### 5.5 Finalización y límites técnicos

- **Horizonte:** duración simulada fija y configurable, 60 s por defecto. Se procesan eventos con `t ≤ T`; los posteriores no se procesan y sus peticiones se contabilizan como **pendientes**.
- **Presupuesto técnico:** máximo de eventos y máximo de peticiones generadas (los valores iniciales están en §14; se ajustan con benchmark). Al alcanzarse, la ejecución termina como **interrumpida** con motivo explícito.
- **Cancelación:** la persona puede cancelar una ejecución (estado **cancelada**).
- Una ejecución interrumpida o cancelada **nunca** se presenta como completada correctamente.
- **Horizonte configurado vs tiempo efectivamente simulado:** se registran ambos, `T` y `T_eff`. En ejecuciones interrumpidas o canceladas `T_eff < T`: todas las métricas temporales usan `T_eff` como ventana, los resultados se marcan como **parciales**, y la comparación advierte cuando se enfrenta una ejecución parcial con una completa.

### 5.6 Métricas

Cada métrica documenta su **población**, su **ventana de observación** y su **denominador**.

Por nodo (todas con definición y fórmula accesibles):

- llegadas al nodo (admitidas + rechazadas), admitidas, rechazadas (con motivo), salidas completadas;
- cola actual, máxima y media (ponderada por tiempo); peticiones en servicio;
- **utilización medida** = tiempo de ocupación efectiva / (C · T_eff), ponderada por tiempo;
- espera media en cola y tiempo medio de servicio observado (sobre las admitidas y servidas);
- throughput de salida.

Globales:

- generadas, completadas, rechazadas (desglosadas por nodo), pendientes;
- **latencia extremo a extremo** de las completadas: media, p50, p95, p99 (nearest-rank, con N declarado);
- **tiempo de espera extremo a extremo** (suma de esperas en cola): media;
- **throughput observado**;
- **tasa de rechazo**;
- **capacidad teórica** por nodo y del sistema (= mínimo de los nodos de la ruta bajo los supuestos del escenario);
- **carga ofrecida** por nodo y utilización ofrecida, claramente separadas de las medidas.

Fórmulas y dimensiones (`E[S]` en ms, tasas en req/s, `T_eff` en s):

- Capacidad teórica de un nodo: `1000 · C / E[S]` req/s.
- `λ_nodo` = llegadas al nodo (admitidas + rechazadas) / `T_eff` req/s. **Cada nodo usa su propia tasa de llegada**; no se usa la demanda del cliente para ambos.
- Carga ofrecida del nodo: `λ_nodo · E[S] / 1000` erlangs.
- Utilización ofrecida: `carga ofrecida / C` (adimensional), distinta de la utilización medida.
- Utilización medida: `tiempo de ocupación efectiva / (C · T_eff)` (adimensional).
- Throughput observado: `completadas / T_eff` req/s.
- Tasa de rechazo: `rechazadas / generadas` (adimensional).

Población, ventana y denominador:

| Métrica                            | Población              | Ventana           | Denominador      |
| ---------------------------------- | ---------------------- | ----------------- | ---------------- |
| Latencia e2e (media y percentiles) | Peticiones completadas | Toda la ejecución | N de completadas |
| Tiempo de espera e2e               | Peticiones completadas | Toda la ejecución | N de completadas |
| Utilización medida                 | Estados del nodo       | `T_eff`           | `C · T_eff`      |
| Cola media                         | Estados del nodo       | `T_eff`           | `T_eff`          |
| Throughput observado               | Peticiones completadas | `T_eff`           | `T_eff` (s)      |
| `λ_nodo` y carga ofrecida          | Llegadas al nodo       | `T_eff`           | `T_eff` (s)      |
| Tasa de rechazo                    | Peticiones generadas   | Toda la ejecución | Generadas        |

Reglas:

- **Invariante:** `generadas = completadas + rechazadas + pendientes`.
- La cola media y la utilización se calculan **ponderando por tiempo** entre cambios de estado, nunca como media aritmética de los estados registrados en cada evento.
- Una métrica sin muestra es **"no disponible"**, nunca 0; se distingue de una métrica que legítimamente vale 0.
- Los percentiles se calculan solo sobre peticiones completadas; rechazadas y pendientes no tienen latencia completa.
- En ejecuciones parciales (interrumpidas o canceladas), todas las métricas temporales usan `T_eff` y se marcan como parciales.

### 5.7 Validación del modelo

Cuatro clases de pruebas, claramente separadas:

1. **Deterministas exactas:** secuencias inyectadas y escenarios pequeños calculables a mano.
2. **Propiedades e invariantes:** conservación de peticiones, no negatividad, unicidad del estado terminal, límites de cola y concurrencia, monotonía temporal, orden de eventos simultáneos (incluidas llegadas a la BD generadas por finalizaciones de la API en el mismo instante).
3. **Estadísticas frente a modelos analíticos:** probabilidades estacionarias de **M/M/c/K** para nodos aislados; Erlang B solo cuando K = C; nunca Erlang B/C fuera de sus supuestos. Se asume explícitamente que las llegadas a la BD emergen de las salidas de la API y no se asumen Poisson aguas abajo.
4. **Pipeline completo:** escenarios controlados con resultados contrastables.

Reglas de tolerancia: **no existe una tolerancia universal**. Cada métrica fija su tolerancia justificándola por magnitud, variabilidad y tamaño de muestra. Las pruebas estadísticas usan semillas fijas y son reproducibles: nada intermitente en CI.

### 5.8 Supuestos y limitaciones (documentados en la app)

- Modelo no bloqueante: no representa el comportamiento universal de una API real.
- Servicio exponencial: simplificación; no modela distribuciones reales de latencia.
- Tránsito de red = 0; la respuesta no cuesta tiempo adicional.
- Sin timeouts, reintentos ni calentamiento en las ejecuciones de usuario.
- Las llegadas a la BD no son necesariamente Poisson.
- Los resultados son didácticos, no predicciones de producción.

## 6. Requisitos funcionales del MVP

| ID  | Requisito                                                          | Criterio de aceptación                                                                                         |
| --- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| R01 | Escenario guiado de saturación con topología fija Cliente→API→BD   | Se recorre objetivo → hipótesis → configurar → ejecutar → observar → comparar → reflexión en una sola pantalla |
| R02 | Editar parámetros: λ, semilla, horizonte; por nodo C, E[S], K      | Cada parámetro con unidad, rango y validación; K ≥ C                                                           |
| R03 | Ejecutar y cancelar una simulación                                 | Estados completada / interrumpida / cancelada visibles con motivo                                              |
| R04 | Reproducir el resultado: play, pausa, velocidad, búsqueda temporal | La reproducción no altera la ejecución ni sus métricas                                                         |
| R05 | Métricas por nodo y globales con explicación progresiva            | Definición breve + interpretación + fórmula y supuestos consultables; no todo escondido en tooltips            |
| R06 | Comparar dos ejecuciones                                           | Tabla con deltas, misma semilla opcional, aviso si cambian varios parámetros                                   |
| R07 | Explorador de eventos filtrable                                    | Filtros por tipo, nodo, petición e intervalo temporal; tabla virtualizada si hace falta                        |
| R08 | Exportar resultados en JSON                                        | Incluye versión del modelo, parámetros, semilla, duración, métricas y estado de finalización                   |
| R09 | Conservar parámetros en localStorage                               | Al recargar se restauran; no hay cuentas ni almacenamiento remoto                                              |
| R10 | Hipótesis opcional por ejecución                                   | Campo libre incentivado por la UI antes de ejecutar                                                            |
| R11 | Transparencia del modelo                                           | Supuestos, unidades, fórmulas y limitaciones consultables                                                      |
| R12 | Interfaz bilingüe es/en                                            | Interfaz, explicaciones educativas, métricas y escenarios traducidos                                           |

## 7. Requisitos no funcionales

- **Corrección:** modelos documentados; invariantes y escenarios de referencia en CI.
- **Accesibilidad:** WCAG 2.2 AA como objetivo; navegación completa por teclado; foco visible; movimiento reducido; estados distinguidos por color + icono + texto; comprobación automática (axe) y manual, documentando el alcance de las comprobaciones realizadas. Superar axe no se declara conformidad completa.
- **Rendimiento:** presupuestos numéricos solo tras medir el motor con cargas de referencia. Protección por límites de entrada y presupuesto de eventos.
- **Mantenibilidad:** TypeScript estricto, pnpm, interfaces claras, sin abstracciones especulativas.
- **Seguridad y privacidad:** no se ejecuta código introducido por usuarios; no hay secretos ni datos reales; email noreply antes del primer commit; revisión de archivos e historial antes de publicar.
- **Experiencia:** desktop-first con experiencia móvil funcional (consulta de resultados, ejecución y edición básica de parámetros); sin promesa de paridad visual.

## 8. Experiencia de usuario

- Flujo guiado en una sola pantalla con estado de progreso; el paso de hipótesis se incentiva antes de ejecutar.
- Diagrama de topología fija con estado agregado por nodo (cola, en servicio, utilización); las peticiones individuales se ven en el explorador de eventos.
- Timeline con reproducción y búsqueda; gráficos simples de evolución temporal (cola y latencia) en SVG propio.
- Panel de resultados con métricas, deltas de comparación y explicación del cuello de botella.
- Explicaciones progresivas: definición breve → interpretación → fórmula y supuestos.
- La animación es una reproducción del registro de eventos, nunca una fuente de métricas.

## 9. Diseño visual

Dirección confirmada: Engineering Studio + Product Experience + Interactive Systems, con identidad propia (no un dashboard administrativo genérico).

- Tema **oscuro exclusivamente** en el MVP; acento principal `#C5E478`; fondos oscuros con superficies diferenciadas.
- Tipografía técnica y legible (sans del sistema para UI, monoespaciada para datos), sin fuentes externas al inicio.
- Diagramas, visualizaciones y métricas como protagonistas; densidad de información controlada; microinteracciones funcionales.
- Evitar estética de terminal, decoración innecesaria y animaciones que dificulten la comprensión.
- **No se cierra la composición visual definitiva aquí:** habrá una revisión de diseño (propuesta visual) antes de implementar la interfaz completa.

## 10. Arquitectura y stack

- **React + TypeScript (estricto) + Vite**, aplicación SPA estática; **pnpm**.
- Un solo paquete con módulos internos: `engine/` (puro, sin React ni DOM), `domain/` (tipos y reglas compartidas), `ui/` (React). El motor es un módulo profundo con API pública mínima: exponer pocas funciones y tipos.
- Estado: `useReducer` + `Context` cuando esté justificado; sin stores externos.
- Topología: SVG/HTML propio para la topología fija; sin React Flow.
- Gráficos: SVG propio simple.
- Reproducción: `requestAnimationFrame` sobre el registro de eventos, separada del cálculo.
- **Motor en Web Worker (decidido con benchmark, ADR-0006):** el peor caso medido bloquea cientos de milisegundos en el hilo principal e impide cancelar; el motor corre en un Web Worker y la cancelación termina el worker. El motor no accede a DOM ni a APIs de entorno: es independiente de ambos entornos y corre igual en Node para los tests.
- i18n: diccionarios tipados es/en con una función `t`, sin librería dedicada.
- Dependencias de producción mínimas (react, react-dom); cada dependencia adicional debe justificarse.
- No monorepo, no React Flow, no stores externos, no patrones arquitectónicos complejos sin necesidad demostrada.

## 11. Testing y CI

- **Vitest** (unitario e integración), **fast-check** (propiedades), **Testing Library** (componentes), **Playwright** (E2E de los flujos críticos, sin limitarse artificialmente a uno, sin duplicar los unitarios).
- CI en GitHub Actions: `format:check`, `lint`, `typecheck`, tests, E2E y build.
- **Cada ticket incluye sus propias pruebas de aceptación.** TB6–TB8 amplían y consolidan la validación del motor; no son el momento en que se empieza a testear.
- Pruebas requeridas como mínimo: reproducibilidad con semilla; orden de eventos simultáneos; conservación de peticiones; límites de concurrencia y cola; rechazos por nodo; finalización temporal; independencia entre simulación y reproducción; comparación de ejecuciones; exportación de resultados; internacionalización (claves es/en completas).
- Sin objetivo numérico de cobertura: cada regla e invariante aprobados deben tener test, y el modelo recibe revisión humana.

## 12. Persistencia y exportación

- Sin backend. Parámetros en `localStorage`; sin importación, cuentas ni almacenamiento remoto.
- **Exportación JSON** (schema versionado): `schemaVersion`, `modelVersion`, fecha, estado de finalización (y motivo), parámetros (λ, semilla, horizonte, nodos con C, E[S], K), métricas globales y por nodo, hipótesis si existe.
- **Registro completo de eventos:** por defecto **no** se incluye (puede ser enorme); se ofrece una opción explícita "incluir registro completo" con aviso de tamaño. El registro incluido va con su recuento.

## 13. Roadmap

- **Fase 1 (MVP):** escenario guiado de saturación y colas; motor DES, topología fija, experimentación, visualización, métricas, comparación y validación matemática.
- **Fase 2:** sandbox libre: topologías configurables y construcción visual de arquitecturas con los conceptos ya validados.
- **Fase 3:** ampliaciones del modelo: caché, fallos, backpressure, timeouts, reintentos y otros fenómenos, priorizados por valor educativo.
- Un escenario guiado adicional antes del sandbox solo si existe una necesidad técnica demostrada; nunca como requisito previo obligatorio.

## 14. Límites y presupuestos (punto de partida revisable con benchmark)

- λ ∈ (0, 1000] req/s; C ∈ [1, 64]; K ∈ [C, 10 000]; E[S] ∈ (0, 60 000] ms; horizonte ∈ (0, 600] s simulados.
- Presupuesto técnico por ejecución: máximo de eventos y máximo de peticiones generadas (valores iniciales conservadores, ajustados tras el benchmark; siempre reportados al alcanzarse).
- **Volumen del registro:** límite explícito de eventos por ejecución y estimación de memoria del registro (eventos × coste medio por evento, medido). La comparación conserva dos ejecuciones, y la exportación puede incluir todos los eventos: el límite se aplica por ejecución, el total retenido se documenta y la exportación completa avisa de su tamaño.
- Presupuesto de rendimiento (medido en ADR-0006): ejecución individual ≤ 1 s en hardware de referencia; 500 000 eventos y 500 000 peticiones por ejecución (≈ 90 MB estimados); como máximo dos ejecuciones retenidas para la comparación.

## 15. Plan de entrega: fases y tickets verticales

Orden por prioridad de valor. "TB" = ticket; cada uno es un incremento verificable.

**Bloque 1 — Motor funcional y verificable**

1. **TB1 Andamiaje:** pnpm, TS estricto, Vite, Vitest, ESLint/Prettier, estructura `engine/ domain/ ui/`, CI básica.
2. **TB2 Núcleo DES:** agenda de eventos con orden total, reloj simulado, registro de eventos, PRNG con semilla y flujos por fuente.
3. **TB3 Nodo de recurso:** cola FIFO, C servidores, K total, rechazo drop-tail, métricas ponderadas por tiempo en un nodo aislado.
4. **TB4 Pipeline C→API→BD no bloqueante:** ciclo de vida por petición, contabilidad terminal, invariantes.
5. **TB5 Límites y estados:** horizonte temporal, presupuesto de eventos, estados completada/interrumpida/cancelada.

**Bloque 2 — Validación matemática** 6. **TB6 Tests exactos:** secuencias inyectadas, escenarios a mano, golden tests con semilla fija. 7. **TB7 Propiedades e invariantes:** fast-check (conservación, no negatividad, K/C, monotonía, orden de simultáneos). 8. **TB8 Validación estadística:** M/M/c/K en nodos aislados con tolerancias justificadas por métrica y semillas fijas, sin flakiness en CI; escenarios controlados del pipeline.

**Bloque 3 — Diseño y experiencia guiada** 9. **TB9 Propuesta de diseño:** tokens, tema oscuro, tipografía, estados accesibles y bocetos de la pantalla guiada → **revisión de diseño con Laura antes de implementar la UI completa**. 10. **TB10 Shell + flujo guiado:** pasos en una pantalla, estados de progreso, i18n es/en con diccionarios tipados. 11. **TB11 Inspector de parámetros:** unidades, validación, rangos, explicaciones progresivas.

**Bloque 4 — Visualización y métricas** 12. **TB12 Topología SVG fija:** nodos con estado agregado y semántica de color + icono + texto. 13. **TB13 Reproducción:** play/pausa/velocidad/búsqueda desde el registro de eventos, desacoplada del cálculo. 14. **TB14 Panel de métricas:** tarjetas, fórmulas, interpretación y gráficos temporales SVG. 15. **TB15 Explorador de eventos:** tabla filtrable.

**Bloque 5 — Comparación y exploración** 16. **TB16 Comparación de ejecuciones:** deltas, misma semilla opcional, avisos. 17. **TB17 Exportación y persistencia:** JSON versionado (registro opcional), localStorage.

**Bloque 6 — Calidad, documentación y despliegue** 18. **TB18 E2E + accesibilidad:** Playwright de flujos críticos, axe, revisión manual, documentación del alcance de las comprobaciones. 19. **TB19a Benchmark inicial del motor:** cargas de referencia, **después de validar el motor y antes de integrarlo completamente con la interfaz**. Decide hilo principal vs Web Worker (especialmente por el requisito de cancelar una ejecución) y fija los presupuestos de rendimiento y el límite de eventos/memoria. 20. **TB19b Validación final de rendimiento:** rendimiento del producto ya integrado, con los presupuestos fijados en TB19a. 21. **TB20 Documentación y despliegue:** README, transparencia del modelo, enlaces a glosario/spec/ADRs, Vercel, CI completa.

Dependencias principales: TB1 → TB2 → TB3 → TB4 → TB5; TB6–TB8 tras TB4; TB9–TB11 tras TB1; TB12–TB15 tras TB3 y TB10; TB16–TB17 tras TB14; TB19a tras TB8 y antes de la integración completa de UI; TB19b tras TB19a y la integración; TB18 y TB20 al final. Las tareas técnicas de cada bloque pueden paralelizarse donde no haya dependencia. Cada ticket entrega sus propias pruebas de aceptación.

## 16. Criterios de aceptación del MVP

1. El escenario guiado se recorre de principio a fin y enseña los seis objetivos de §2.
2. Motor validado con las cuatro clases de pruebas de §5.7 y sus invariantes en CI.
3. Métricas con definición, interpretación y fórmula; cola/utilización ponderadas por tiempo; "no disponible" ≠ 0.
4. Comparación de dos ejecuciones, explorador de eventos y exportación JSON funcionando.
5. Interfaz es/en completa, accesible (objetivo WCAG 2.2 AA con el alcance de las comprobaciones documentado; superar axe no se declara conformidad), en tema oscuro, desktop-first con móvil funcional.
6. CI verde: format, lint, typecheck, tests, E2E y build.
7. Revisión humana del modelo de simulación y revisión de diseño de la interfaz.
8. Despliegue estático en Vercel, sin backend.
9. Las ejecuciones interrumpidas o canceladas se reportan como parciales usando `T_eff`, y la comparación advierte frente a ejecuciones completas.

## 17. Riesgos y decisiones condicionadas

- **Web Worker:** solo si el benchmark demuestra bloqueo perceptible o impide cancelar.
- **React Flow / stores:** solo si el sandbox o la complejidad lo justifican.
- **i18n es/en desde el MVP:** decisión de producto; vigilar que las dos traducciones se mantengan correctas.
- **Presupuesto de eventos:** ajustar con benchmark para no bloquear el navegador.
- **Interfaz móvil:** definir en el diseño (TB9) qué edición es viable, sin prometer paridad.
