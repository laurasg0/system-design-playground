# System Design Playground

Herramienta web didáctica para experimentar con arquitecturas de sistemas: construye una arquitectura visual, aplícale carga y observa colas, latencia, capacidad y, más adelante, caché y fallos.

**Estado:** MVP en desarrollo. Primer escenario guiado: saturación y colas (Cliente → API → BD).

## Stack

- React 19 + TypeScript 7 (estricto) + Vite 8
- pnpm
- Vitest + fast-check (motor) · Playwright + axe (E2E y accesibilidad)

## Empezar

```bash
pnpm install
pnpm dev
```

## Scripts

| Script                                | Qué hace                                 |
| ------------------------------------- | ---------------------------------------- |
| `dev`                                 | Servidor de desarrollo                   |
| `build`                               | Typecheck + build estático               |
| `test`                                | Tests unitarios y de simulación (Vitest) |
| `e2e`                                 | Tests E2E (Playwright)                   |
| `typecheck` / `lint` / `format:check` | Calidad                                  |

## Arquitectura

```
src/
  engine/   motor DES puro (sin React ni DOM): eventos, PRNG, nodos de recurso, pipeline
  domain/   tipos y reglas compartidas
  ui/       React: flujo guiado, i18n es/en, métricas, explorador de eventos
```

- El motor se prueba sin DOM y corre en un Web Worker en la app.
- El registro de eventos es la fuente de verdad; las métricas se derivan del motor, nunca de la animación.

## Documentación

- [Especificación](docs/spec.md) · [Glosario](GLOSSARY.md) · [ADRs](docs/adr/)
- [Validación del motor](docs/engine-validation.md) · [Rendimiento](docs/performance.md) · [Accesibilidad](docs/a11y-review.md) · [Diseño](docs/design-proposal.md)

## Modelo y limitaciones

Modelos didácticos con supuestos simplificados (servicio exponencial, sin tiempo de red, sin timeouts ni reintentos en el MVP): no son predicciones de producción. Ver la especificación.

Sin backend ni cuentas; la configuración se guarda en el navegador.
