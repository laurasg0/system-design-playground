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
