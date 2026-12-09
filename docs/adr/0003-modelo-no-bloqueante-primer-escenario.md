# Modelo no bloqueante en el primer escenario

**Status**: accepted

En el primer escenario, la API libera su unidad de procesamiento en cuanto despacha la petición a la base de datos, y la petición solo se considera completada globalmente cuando termina en la BD. Con esto cada nodo es una cola independiente, verificable a mano (utilización = λ·E[S]/C por nodo), y los estados esperando / procesando / completada son inequívocos en cada nodo. El modelo bloqueante (el worker de la API espera la respuesta de la BD y propaga la saturación) se reserva como variante de un escenario posterior sobre backpressure, y no se implementan ambas semánticas ahora.

## Considered Options

- **Bloqueante**: más realista para APIs síncronas y más rico para enseñar backpressure, pero anida el tiempo de la BD dentro del servicio de la API y complica la verificación manual y la distinción de estados.

## Consequences

El modelo documenta explícitamente que no representa el comportamiento universal de una API real.
