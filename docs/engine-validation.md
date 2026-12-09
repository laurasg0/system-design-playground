# Validación exacta del motor

Escenarios calculados a mano en `src/engine/simulation/run-scenario-exact.test.ts`. Las secuencias inyectadas sustituyen al PRNG; cada `rawFor(t, media)` produce el uniforme que el muestreo exponencial convierte de vuelta en `t` (error solo de coma flotante).

## Escenario A: una petición (latencia 250 ms)

Llegada a 100 ms; servicio API 50 ms → fin API a 150 ms; servicio BD 200 ms → fin a 350 ms.

- Latencia = 350 − 100 = 250 ms.
- Utilización API = 50 / 1000 = 0.05; BD = 200 / 1000 = 0.2.
- Ventana T = 1000 ms.

## Escenario B: cola y rechazos en la API

Llegadas cada 10 ms (4 peticiones), servicio API 100 ms con C = 1, K = 2; servicio BD 50 ms.

- a llega a 10 y ocupa la API hasta 110. b llega a 20 y espera. c (30) y d (40) encuentran el nodo lleno: rechazadas en la API.
- b entra a servicio a 110 y termina a 210; su BD va de 210 a 260.
- Latencias: a = 150, b = 240 → media 195.
- Utilización API = 200 / 300 = 2/3; cola media = 90 / 300 = 0.3; espera media = (0 + 90) / 2 = 45.
- Utilización BD = 100 / 300 = 1/3. Throughput = 2 / 0.3 s = 20/3 req/s.

## Escenario C: rechazo en la BD

Llegadas a 10 y 20 ms; servicio API 50 ms (C = 1, K = 2); servicio BD 100 ms (C = 1, K = 1).

- a: API 10–60, BD 60–160. b: espera en API, entra a 60, termina a 110; llega a la BD a 110, que sigue ocupada hasta 160 → rechazada en la BD.
- Latencias: a = 150. Utilización API = 100 / 200 = 0.5; BD = 100 / 200 = 0.5.

## Escenario D: empate exacto entre fin de servicio y llegada

Se usa el mismo uniforme `SAME_DRAW = 0.5` en los tres flujos, de modo que los tiempos de servicio de la API y de la BD son bit a bit iguales: `t = media · ln 2`.

- a: API s–2s, BD 2s–3s. b llega a 2s y es atendida en el acto (el fin de servicio de a se procesa antes que la llegada); su fin de API es 3s.
- A 3s coinciden el fin de servicio de la BD de a y la llegada a la BD de b. Con K = C = 1 en ambos nodos, un orden incorrecto produciría rechazos espurios; el test exige cero rechazos y que el inicio de servicio de b coincida exactamente con su llegada.

## Tolerancias

`toBeCloseTo(valor, 6)` en los escenarios inyectados solo absorbe el error de coma flotante al recuperar los tiempos objetivo (≈1e-10 relativo). No es una tolerancia estadística: la validación frente a M/M/c/K es otra clase de test (TB8) con sus propias tolerancias justificadas por métrica.

## Validación estadística frente a M/M/c/K (TB8)

Clase de test distinta de los escenarios exactos anteriores: aquí no se fijan tiempos, se compara el comportamiento estacionario del motor con la teoría.

**Método.** N = 10 ejecuciones independientes con semillas fijas (100-109 para nodos aislados, 200-209 para el pipeline) de T = 600 s simulados. Cada métrica (bloqueo = rechazadas / llegadas, cola media ponderada por tiempo, utilización) produce un valor por ejecución; se calcula la media y un intervalo de confianza del 95 % (t de Student, df = N − 1) y se exige que el valor de referencia M/M/c/K caiga dentro. La tolerancia es, por tanto, específica de cada métrica y se deriva de la variabilidad observada y del tamaño de muestra, no de un porcentaje universal. Con semillas fijas el resultado es determinista en CI: no hay tests intermitentes.

**Referencia y magnitudes.** Probabilidades estacionarias de M/M/c/K. Para el caso de un servidor con a = 0.8 y K = 10 la referencia es: rechazo ≈ 0.023, cola media ≈ 2.19 y utilización ≈ 0.78; el semiintervalo del IC se calcula de la muestra (orden de 0.001-0.002 para el rechazo, ≈ 7 % relativo para la cola). Erlang B se usa solo cuando K = C, con una implementación recursiva independiente de la de las probabilidades estacionarias.

**Pipeline controlado.** No se asume Poisson aguas abajo. El escenario satura deliberadamente el nodo limitante (BD con capacidad 2 req/s frente a una demanda de 50 req/s, con la API sobrada): bajo sobrecarga sostenida el nodo cuello está ocupado casi todo el tiempo, así que el throughput completado debe converger a su capacidad y su utilización acercarse a 1, mientras la utilización de la API queda muy por debajo. La tolerancia del ±5 % alrededor de la capacidad se justifica porque la sobrecarga es 25× y las desviaciones restantes son calentamiento, borde del horizonte y error de muestreo (<2 %).

**Limitación.** Un IC que contiene la referencia es un criterio de no rechazo: no demuestra la ausencia de un sesgo pequeño del motor. Las semillas están fijas; cambiarlas exige re-verificar los resultados.

**Coste.** Estos tests son los más lentos de la suite (ejecuciones de 600 s simulados × 10 semillas); se mantienen porque son la única clase que contrasta el motor contra la teoría.
