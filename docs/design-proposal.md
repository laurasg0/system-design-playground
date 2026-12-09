# Propuesta de diseño visual (TB9)

Dirección: Engineering Studio + Product Experience + Interactive Systems. Producto de aprendizaje de ingeniería, no un dashboard administrativo. Pendiente de la revisión de Laura antes de cerrar la UI completa.

## Tokens (tema oscuro)

| Token              | Valor     | Uso                              |
| ------------------ | --------- | -------------------------------- |
| `--background`     | `#0B0F0C` | Fondo base                       |
| `--surface`        | `#131914` | Paneles                          |
| `--surface-raised` | `#1A221C` | Tarjetas elevadas                |
| `--border`         | `#26302A` | Bordes y separadores             |
| `--foreground`     | `#E8ECE9` | Texto principal                  |
| `--muted`          | `#9AA69E` | Texto secundario                 |
| `--accent`         | `#C5E478` | Acento principal, énfasis, éxito |
| `--accent-ink`     | `#0B0F0C` | Texto sobre acento               |
| `--warning`        | `#E8B84B` | Saturación                       |
| `--danger`         | `#FF6B6B` | Cola llena / rechazo             |
| `--info`           | `#6EC1E4` | Información neutra               |

Los contrastes se verifican programáticamente en TB18; ningún color es el único portador de significado.

## Tipografía

- Interfaz: sans del sistema (`system-ui`).
- Datos, métricas y fórmulas: monoespaciada (`ui-monospace`).
- Escala: 12/14/16/20/28 px; titulares 600, datos 500.

## Composición (desktop)

```
┌──────────────────────────────────────────────────────────┐
│ Cabecera: escenario · paso activo · estado · [es|en]      │
├─────────────┬──────────────────────────────┬─────────────┤
│ Inspector   │ Lienzo (topología fija)      │ Resultados  │
│ parámetros  │ Cliente → API → BD          │ métricas    │
│             │                              │             │
├─────────────┴──────────────────────────────┴─────────────┤
│ Timeline: reproducción, velocidad, búsqueda temporal     │
└──────────────────────────────────────────────────────────┘
```

Móvil: columna única (pasos → configuración → ejecutar → resultados), sin prometer paridad de edición.

## Flujo guiado

Chips de progreso: Objetivo → Hipótesis → Configura → Ejecuta → Observa → Compara → Reflexiona. Una sola pantalla; el contenido del paso activo cambia sin modales. La hipótesis es opcional pero la UI incentiva escribirla antes de ejecutar.

## Estados de nodo

Cada estado usa color + icono + texto (nunca solo color): normal, saturado (▲), cola llena (■), rechazos (contador). Leyenda con unidades siempre visible.

## Movimiento

Transiciones de 120-160 ms para estados y paneles; sin animaciones decorativas. `prefers-reduced-motion` desactiva la reproducción automática. La animación reproduce el registro de eventos; nunca es la fuente de las métricas.
