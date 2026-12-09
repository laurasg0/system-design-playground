# Presupuesto de ejecución y entorno del motor

**Status**: accepted

Mediciones del motor puro en Node 22 (Windows, 5 repeticiones, mediana) con cargas de referencia: escenario típico (60 s simulados, λ = 20/s) ≈ 5 ms y 8 400 eventos; parámetros máximos (60 s, λ = 1000/s, C = 64) ≈ 246 ms y 366 000 eventos (≈ 65 MB de heap); ejecución acotada por presupuesto (1 000 000 de eventos) ≈ 274 ms. El caso típico cabe en el hilo principal, pero el peor caso bloquea la interfaz cientos de milisegundos e impide cancelar: por eso el motor se ejecuta en un Web Worker y la cancelación se implementa terminando el worker. Presupuesto: una ejecución individual ≤ 1 s en el hardware de referencia; 500 000 eventos por ejecución (≈ 90 MB estimados a los ~180 B/evento medidos) y como máximo dos ejecuciones retenidas para la comparación.

## Considered Options

- **Hilo principal**: suficiente para el caso típico, pero el peor caso congela la UI y no permite cancelar.
- **Web Worker**: añade mensajería y clonado del resultado, pero mantiene la interfaz fluida y hace la cancelación real.

## Consequences

El motor sigue siendo puro (sin DOM) y corre igual en Node para los tests. La UI recibe el resultado por mensaje, con un único clonado estructurado. Los límites pueden revisarse si se mide una representación del registro más compacta.
