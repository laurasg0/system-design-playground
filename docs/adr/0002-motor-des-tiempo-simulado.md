# Motor de eventos discretos en tiempo simulado

**Status**: accepted

Se evaluaron tres paradigmas para el motor: modelo analítico, simulación por pasos temporales y simulación de eventos discretos. Elegimos eventos discretos en tiempo simulado: las peticiones son entidades discretas y los eventos (llegada, inicio y fin de servicio, rechazo) se procesan en orden de tiempo simulado, sin depender del reloj real. Así la contabilidad de peticiones es exacta por construcción, la ejecución es reproducible con semilla, y el registro de eventos puede reproducirse en la interfaz sin convertirse en la fuente de verdad de las métricas.

## Considered Options

- **Modelo analítico**: rápido, pero no expresa cola finita con rechazo, cuello de botella entre nodos y trazabilidad por petición sin fórmulas ad hoc. Se conserva como oráculo de validación.
- **Pasos temporales**: aproximado y sensible a la resolución y al orden de actualización.

## Consequences

El motor debe ser un módulo puro, testeable sin DOM ni animaciones, con un orden total de eventos determinista (ver ADR-0001).
