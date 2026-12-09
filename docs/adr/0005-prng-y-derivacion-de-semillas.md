# PRNG del motor y derivación de semillas

**Status**: accepted

El motor usa Mulberry32, un PRNG de 32 bits conocido y documentado, implementado dentro del motor y nunca `Math.random`. Cada fuente de aleatoriedad (llegadas, servicio de la API, servicio de la BD) recibe su propia secuencia: `semilla_fuente = splitmix32(semilla ^ fnv1a32(nombre_fuente))`, de modo que cambiar una fuente no altera las muestras de las demás. El muestreo exponencial usa transformada inversa `t = −media · ln(1 − u)` con `u = (raw · 2³² + 0.5) / (2³² + 1)`, que mantiene `u` estrictamente dentro de (0,1) para cualquier `raw ∈ [0,1)` y garantiza duraciones estrictamente positivas.

## Consequences

Misma semilla y mismos parámetros reproducen el mismo registro; con parámetros distintos no se garantiza recibir las mismas muestras. Los tests pueden inyectar secuencias fijas en lugar del PRNG.
