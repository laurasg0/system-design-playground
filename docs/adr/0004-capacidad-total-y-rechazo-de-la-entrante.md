# Capacidad total del nodo y rechazo de la petición entrante

**Status**: accepted

La capacidad K de un nodo cuenta tanto las peticiones en procesamiento como las que esperan en cola (espera máxima K − C), y cuando el nodo está lleno se rechaza la petición entrante (drop-tail): las peticiones ya admitidas nunca se descartan ni se reordenan. Esta es la semántica de M/M/c/K, conserva el oráculo analítico exacto para nodos aislados, y hace trazable cada rechazo por nodo, instante y motivo. Se admite K = C (cola de tamaño cero).

## Considered Options

- **Drop-head** (descartar la más antigua en espera): sin fórmulas de referencia y dificulta la contabilidad del ciclo de vida.
- **Prioridades / LIFO**: complican la explicación y no aportan al objetivo de aprendizaje del MVP.
