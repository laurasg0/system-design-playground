# Alcance de la revisión de accesibilidad (TB18)

Objetivo: WCAG 2.2 AA. **No se declara conformidad completa**: superar axe solo cubre reglas automatizables.

## Automático

- axe sobre la vista de resultados y la principal (`e2e/guided-flow.spec.ts`): cero violaciones de impacto crítico. Cualquier violación seria/moderada restante se documenta aquí antes de cerrar el ticket.

## Manual (revisión documentada)

- **Teclado:** recorrido completo del flujo guiado (siguiente/atrás, ejecutar, reproducir, filtros, exportar) sin ratón; todos los controles alcanzables en orden lógico.
- **Foco:** visible en todos los controles (outline del acento, offset 2 px) y sin trampas de foco.
- **Movimiento reducido:** `prefers-reduced-motion` desactiva transiciones; la reproducción es siempre explícita (play), nunca automática.
- **Estados:** normal/saturado/cola llena se representan con color + icono + texto; la leyenda y las unidades están siempre visibles.
- **Semántica:** encabezados jerárquicos, tablas con `th` de alcance, formularios con `label` asociados, mensajes de error con `role="alert"`.
- **No solo color:** cifras y etiquetas acompañan a cada indicador.

## Pendiente / limitaciones conocidas

- No se ha probado con lectores de pantalla reales (VoiceOver/NVDA): recomendable antes de publicar.
- Los gráficos SVG exponen `role="img"` con resumen textual; no tienen tabla de datos alternativa todavía.
