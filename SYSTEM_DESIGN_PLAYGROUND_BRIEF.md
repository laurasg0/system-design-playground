# System Design Playground — Product Discovery Brief

**Estado:** propuesta inicial para discovery, no especificación aprobada ni implementación.  
**Responsable de producto:** Laura Sarmiento.  
**Agente principal:** OpenCode, con skills de AI Hero.  
**Repositorio:** independiente del portfolio; candidato a público desde su concepción.

## 0. Instrucción inicial para el agente

Lee este documento completo. Si las skills de AI Hero no están configuradas en este repositorio, utiliza su flujo de setup antes de comenzar. Comprueba los nombres y contratos de las skills realmente instaladas. A continuación ejecuta `grill-with-docs` para contrastar esta visión con Laura, una decisión relevante cada vez, recomendando una respuesta y explicando sus consecuencias. No empieces a generar código, scaffold, dependencias, tickets publicados ni arquitectura definitiva durante el grilling. No vuelvas a preguntar decisiones confirmadas salvo contradicción o bloqueo. Si el repositorio está vacío, este brief es la fuente inicial de verdad.

Las propuestas de este documento son hipótesis para discutir, no instrucciones de implementación cerradas. Registra las decisiones confirmadas en la documentación del proyecto conforme a las skills. No inventes experiencia, métricas ni resultados.

## 1. Visión confirmada

System Design Playground es una herramienta web didáctica para construir arquitecturas visuales y simular tráfico, capacidad, latencia, caché y fallos. Su objetivo es aprender arquitectura de software, redes, sistemas y despliegues mediante experimentación, y demostrar comprensión técnica mediante un producto propio y un motor de simulación verificable.

No es un editor de diagramas convencional ni una plataforma de monitorización real. La diferencia buscada es poder modificar un sistema y observar las consecuencias de las decisiones. Los modelos simplificados deben identificarse como didácticos, nunca como mediciones reales o predicciones fiables de producción.

Decisiones previas: proyecto independiente del portfolio, código nuevo apto para publicación, acento verde lima `#C5E478`. Alcance exacto, stack, modelo matemático y arquitectura siguen abiertos. El proyecto aún no está implementado.

## 2. Problema y público (hipótesis)

Los diagramas estáticos explican componentes pero no siempre permiten comprender sus interacciones bajo carga, saturación o fallos. La documentación de infraestructura suele exigir conocimientos previos y no permite experimentar de forma inmediata.

Público inicial propuesto: estudiantes y desarrolladores junior que conocen aplicaciones web y APIs pero quieren entender sistemas distribuidos. Laura es la primera usuaria y debe poder explicar y validar cada modelo sin depender de IA. Público secundario: profesionales que quieran explorar ejemplos didácticos y evaluadores técnicos que quieran entender las decisiones del proyecto.

Resultado esperado: pasar de memorizar términos a formular hipótesis, experimentar, observar resultados y justificar decisiones con sus limitaciones.

## 3. Experiencia de producto propuesta

Bucle principal: elegir un escenario → construir o modificar una arquitectura → configurar una carga → ejecutar la simulación → observar métricas y eventos → cambiar una decisión → comparar resultados → entender el porqué.

Ejemplo de recorrido: una API recibe peticiones y consulta una base de datos. El usuario aumenta la carga hasta observar saturación, introduce una caché y compara resultados bajo los mismos supuestos. Después provoca un fallo y analiza qué peticiones se ven afectadas. No se presupone que una caché siempre mejore el sistema.

### Interfaz candidata

- Barra superior: escenario, ejecución, pausa, reinicio y velocidad si el modelo lo permite.
- Biblioteca de componentes con explicación de su propósito.
- Lienzo central con nodos, conexiones y visualización del flujo.
- Inspector contextual de parámetros y unidades.
- Panel de resultados: métricas, eventos y explicación de cuellos de botella.
- Escenarios guiados con objetivo, hipótesis y preguntas de reflexión.

La disposición exacta, la edición táctil y la necesidad de arrastrar nodos se decidirán durante discovery. Priorizar una experiencia usable sobre un lienzo visualmente espectacular.

## 4. Requisitos funcionales candidatos

| ID  | Capacidad             | Criterio observable candidato                                                                      |
| --- | --------------------- | -------------------------------------------------------------------------------------------------- |
| F01 | Arquitectura editable | Crear, configurar, conectar y eliminar componentes permitidos; explicar conexiones inválidas.      |
| F02 | Carga de trabajo      | Configurar tasa de llegada, duración y parámetros relevantes con unidades y límites explícitos.    |
| F03 | Ejecución             | Iniciar y reiniciar un escenario; detenerlo o pausarlo si el modelo lo admite.                     |
| F04 | Observabilidad        | Mostrar peticiones completadas, fallidas, latencia y saturación según las definiciones del modelo. |
| F05 | Capacidad y colas     | Demostrar qué sucede cuando la demanda supera la capacidad, sin confundir cola con procesamiento.  |
| F06 | Caché                 | Representar hits, misses y su impacto en carga y latencia; declarar la política utilizada.         |
| F07 | Fallos                | Introducir un fallo controlado y mostrar su efecto; recuperación si se incluye en el modelo.       |
| F08 | Comparación           | Repetir un escenario con parámetros equivalentes y comparar resultados.                            |
| F09 | Aprendizaje guiado    | Al menos un escenario con explicación, hipótesis y ejercicio verificable.                          |
| F10 | Transparencia         | Consultar supuestos, unidades, fórmulas o reglas y limitaciones de cada simulación.                |

No todos estos requisitos tienen que entrar en la primera entrega. El grilling debe priorizarlos y convertirlos en criterios concretos, no aprobarlos en bloque.

## 5. MVP candidato y límites

Primer incremento vertical recomendado: escenario preconfigurado cliente → API → base de datos, con carga configurable, capacidad finita y resultados reproducibles. Debe ser posible demostrar y explicar un cuello de botella antes de construir un editor generalista.

Después, según prioridad: edición de topología, caché, fallos y comparación de escenarios. Componentes candidatos: cliente/generador de tráfico, servicio API, base de datos, caché y balanceador. El balanceador, las réplicas y otros componentes no son obligatorios para el primer incremento.

Fuera del MVP por defecto: despliegue real de infraestructura, integración con cuentas cloud, tráfico real, benchmarking de proveedores, Kubernetes completo, simulación de protocolos a nivel de paquetes, colaboración en tiempo real, marketplace, monetización, IA generativa, autenticación y backend remoto sin necesidad demostrada. Persistencia local, exportación/importación y multidioma son decisiones abiertas.

## 6. Motor de simulación: núcleo técnico

Separar conceptualmente el modelo del sistema, el motor, la presentación y los resultados. Esta separación es una recomendación de diseño, no una arquitectura de carpetas aprobada.

### Alternativas a discutir

- Modelo analítico: fórmulas simples, resultados rápidos, limitaciones para transitorios y fallos.
- Simulación por pasos temporales: comprensible y animable, pero sensible a resolución y orden de actualización.
- Simulación de eventos discretos: adecuada para llegadas, colas, finalizaciones y fallos; mayor complejidad de implementación.

No elegir por moda. Comparar precisión didáctica, dificultad, rendimiento, reproducibilidad y capacidad de explicación. Puede ser útil empezar con un modelo pequeño y evolucionarlo.

### Semántica que debe definirse antes de implementar

- Tiempo simulado frente a tiempo real de animación; unidades coherentes (ms, s, req/s).
- Llegadas deterministas o estocásticas; semilla si hay aleatoriedad.
- Capacidad, concurrencia, tiempo de servicio, espera, límites de cola y política de rechazo.
- Enrutamiento, conexiones válidas, ciclos y bifurcaciones; evitar duplicar peticiones accidentalmente.
- Latencia extremo a extremo y percentiles calculados sobre una población explícita; tratamiento de fallos y peticiones pendientes.
- Caché: clave o abstracción de hit rate, TTL si procede, misses y carga aguas abajo. No simular coherencia si no se ha modelado.
- Fallos: instante, duración, efecto sobre peticiones en curso y recuperación; retries/timeouts solo si se definen explícitamente.
- Límites de tamaño, duración y carga para que la simulación no bloquee el navegador.

### Invariantes y ejemplos de validación candidatos

- Misma configuración y semilla producen los mismos resultados, si el modelo es determinista bajo esas condiciones.
- Peticiones generadas = completadas + fallidas + pendientes, si se contabilizan peticiones lógicas y no intentos; definir retries por separado.
- Latencias y tamaños de cola no negativos; sin divisiones por cero ni NaN.
- Sin tráfico, no aparecen peticiones completadas; métricas sin muestra se muestran como no disponibles cuando corresponda.
- En un escenario sin cola ni fallos, la latencia coincide con los tiempos de servicio y tránsito definidos.
- Una prueba de saturación verifica el comportamiento previsto de la política de cola/rechazo, no una cifra arbitraria.
- Un fallo y un escenario de caché se contrastan con casos pequeños calculados manualmente.

El motor debe poder probarse sin depender del DOM ni de las animaciones. La animación representa resultados del modelo; no es la fuente de verdad de las métricas. Si se emplean aproximaciones, documentarlas junto a ejemplos reproducibles.

## 7. Dirección creativa y UX

Acento confirmado: `#C5E478`. Propuesta: identidad técnica, oscura, limpia y diferenciada del naranja del portfolio; cuadrícula discreta, nodos legibles, conexiones significativas, paneles de métricas y tipografía monoespaciada para datos. Evitar estética hacker, efectos decorativos que dificulten lectura y exceso de paneles.

Los estados normales, saturados y fallidos deben distinguirse también mediante texto, iconos o patrones, no solo color. Incluir leyenda y unidades, foco visible, teclado y movimiento reducido. El usuario debe poder consultar resultados sin seguir una animación. Definir qué experiencia móvil es viable; no prometer paridad de edición sin validarla.

## 8. Requisitos no funcionales candidatos

- Corrección: modelos documentados, invariantes y escenarios de referencia automatizados.
- Rendimiento: límites explícitos y mediciones reproducibles en dispositivos acordados; no fijar cifras sin una carga de referencia.
- Accesibilidad: objetivo WCAG 2.2 AA, navegación por teclado y alternativa a interacciones exclusivamente de arrastre; verificar manual y automáticamente.
- Mantenibilidad: TypeScript si se confirma, interfaces claras, módulos cohesionados, sin abstracciones especulativas.
- Seguridad: no ejecutar código arbitrario introducido por usuarios; validar configuraciones y archivos importados si existen; no secretos ni datos reales.
- Entrega: instalación reproducible, lint, typecheck si aplica, tests, build y CI; despliegue y proveedor por decidir.
- Privacidad: sin información de Estudio YOBO ni de repositorios privados. Configurar email noreply antes del primer commit y revisar archivos e historial antes de publicar.

## 9. Arquitectura y stack: decisiones abiertas

Comparar alternativas según el producto, no copiar automáticamente el stack del portfolio. Preguntas: SPA o framework con prerenderizado; React/TypeScript u otra opción; SVG, Canvas o biblioteca de grafos (por ejemplo React Flow); motor en hilo principal o Web Worker cuando exista evidencia; estado local o store; persistencia y formato de escenarios; despliegue estático o servidor. Evaluar accesibilidad, facilidad de pruebas, coste de mantenimiento y licencia de dependencias.

Vercel es un candidato natural por el contexto del portfolio, no una obligación para este repositorio. Evitar backend, base de datos y servicios de pago hasta justificar su necesidad.

## 10. Grilling: orden recomendado

Resolver dependencias entre decisiones, una pregunta relevante cada vez. Proponer una recomendación y esperar confirmación antes de cerrar decisiones de producto.

1. ¿Cuál es la primera experiencia de aprendizaje que debe funcionar de principio a fin? ¿Escenario guiado, sandbox libre o ambos por fases?
2. ¿Qué conocimientos previos tiene el usuario objetivo y qué debe poder explicar al terminar?
3. ¿Qué componentes, parámetros y fenómenos son imprescindibles para esa experiencia? ¿Qué queda explícitamente fuera?
4. ¿Qué significa simular en este producto? Elegir modelo temporal, unidades, semántica y precisión didáctica.
5. ¿Cómo se validará el modelo con ejemplos manuales e invariantes? ¿Qué métricas se muestran?
6. ¿Qué operaciones de edición, comparación, guardado y reinicio necesita el MVP?
7. ¿Qué diseño, interacción, idiomas y dispositivos se soportan inicialmente?
8. ¿Qué arquitectura y stack satisfacen esas decisiones con menor complejidad? ¿Qué alternativas se descartan y por qué?
9. ¿Qué criterios de aceptación, límites y estrategia de pruebas/entrega cierran el MVP?

## 11. Flujo de trabajo con AI Hero

Usar las skills instaladas según sus instrucciones reales; esta secuencia es orientativa y no sustituye sus contratos.

1. Setup de skills y repositorio: confirmar tracker, labels, permisos y documentación de dominio. GitHub Issues es candidato preferido por continuidad con el portfolio.
2. `grill-with-docs`: resolver incertidumbres, registrar decisiones y distinguir propuestas de acuerdos.
3. `domain-modeling`: establecer vocabulario compartido cuando aporte valor (Scenario, Component, Connection, Workload, Request, Event, Simulation Run, Metric, Failure, etc. son nombres candidatos).
4. `to-spec`: especificación aprobable, con objetivos, alcance, no objetivos y aceptación.
5. `to-tickets`: incrementos verticales verificables, dependencias y separación de revisión humana. Publicar issues solo con autorización.
6. `implement` o `implement-spec` y `tdd`: pruebas de comportamiento, primer tracer bullet extremo a extremo, refactorización incremental.
7. `diagnosing-bugs` cuando proceda y `code-review` antes de integrar. Usar las skills disponibles para revisión de estándares y especificación.

Documentación resultante según necesidad: PRD, arquitectura, design system, glosario, ADRs, roadmap, README y AGENTS. No crear documentación redundante ni estados duplicados entre issues y archivos.

## 12. Calidad, aprendizaje y evidencias

Laura debe poder explicar el modelo, reproducir ejemplos sin IA, justificar alternativas y depurar discrepancias. Incluir revisión humana del modelo de simulación antes de ampliar componentes y revisión visual de la experiencia. Registrar resultados reales de tests, limitaciones y decisiones; no utilizar número de tests como prueba automática de calidad.

Definition of Done candidata: escenario funcional, resultados contrastados con casos manuales, pruebas del motor y de integración, experiencia accesible, documentación de supuestos, CI verde y revisión humana. Publicación solo tras revisión de privacidad y autorización.

No realizar commits, pushes, merges, despliegues, cambios destructivos ni publicación de issues sin autorización explícita o permiso de alcance previamente acordado. Mantener el repositorio privado durante la preparación si Laura así lo decide; el objetivo de código público no equivale a permiso para publicar inmediatamente.

## 13. Primer mensaje esperado de OpenCode

Tras leer el brief y configurar las skills si procede, resume brevemente las decisiones confirmadas, identifica la incertidumbre de mayor impacto y formula la primera pregunta de grilling con tu recomendación. No presentes una especificación definitiva ni empieces a implementar. El objetivo es descubrir el producto junto a Laura.

---

Procedencia: visión confirmada en la planificación profesional y en la sección System Design Playground de `04_PROYECTOS_PERSONALES.md`. El resto son propuestas de discovery elaboradas para iniciar el nuevo repositorio; no representan funcionalidades existentes ni decisiones ya aprobadas. Este archivo es autónomo y no requiere copiar documentación privada del portfolio.
