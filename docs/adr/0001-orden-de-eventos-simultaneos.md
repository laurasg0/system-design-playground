# Orden total de eventos simultáneos

**Status**: accepted

En el motor DES, varios eventos pueden coincidir en el mismo instante simulado. Ordenamos la agenda por la tupla (tiempo, prioridad de tipo, número de secuencia), con las finalizaciones de servicio antes que las llegadas y una secuencia monotónica para desempatar. Así una liberación de capacidad nunca se pierde frente a una llegada en el mismo instante (evita rechazos espurios) y la ejecución es totalmente determinista. Alternativas descartadas: orden de inserción en la agenda (depende de detalles internos de cuándo se programó cada evento) y procesamiento en lote (difumina la causalidad y complica la trazabilidad).

## Consequences

Los tests deben cubrir empates explícitos, incluidas llegadas a la BD generadas por finalizaciones de la API en el mismo instante.
