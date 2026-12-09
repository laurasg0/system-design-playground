# Validación final de rendimiento (TB19b)

Medición del producto integrado con Playwright (Chromium), servidor de desarrollo y hardware de referencia local (Windows).

| Escenario                                                                     | Tiempo extremo a extremo en la UI |
| ----------------------------------------------------------------------------- | --------------------------------- |
| Máximo de referencia: 60 s simulados, λ = 1000/s, C = 64 por nodo, K = 10 000 | **893 ms**                        |

Método: `e2e/performance.spec.ts` configura los parámetros máximos en el inspector, pulsa Ejecutar y mide hasta que los resultados son visibles. Incluye arranque del Web Worker, ejecución, clonado del resultado y render.

Decisión: cumple el presupuesto de ≤ 1 s por ejecución (ADR-0006), con margen estrecho. El número varía con el hardware (la CI solo impone una guarda de 5 s como smoke). No se requiere optimización ahora; si futuras mediciones superan el presupuesto, las primeras palancas son reducir el límite de eventos o compactar la representación del registro.
