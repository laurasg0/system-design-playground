import type { Point } from '../metrics/series'

export interface ChartSeries {
  readonly label: string
  readonly points: readonly Point[]
  readonly color: string
}

interface LineChartProps {
  readonly title: string
  readonly series: readonly ChartSeries[]
  readonly durationMs: number
  readonly unit: string
  readonly emptyLabel: string
}

export function LineChart({ title, series, durationMs, unit, emptyLabel }: LineChartProps) {
  const width = 640
  const height = 160
  const padding = 28
  const allPoints = series.flatMap((item) => item.points)

  if (allPoints.length === 0) {
    return (
      <figure className="chart">
        <figcaption>{title}</figcaption>
        <p className="hint">{emptyLabel}</p>
      </figure>
    )
  }

  const maxValue = Math.max(1, ...allPoints.map((point) => point.value))
  const x = (timeMs: number) => padding + (timeMs / Math.max(durationMs, 1)) * (width - padding * 2)
  const y = (value: number) => height - padding - (value / maxValue) * (height - padding * 2)
  const summary = `${title}: ${series
    .map((item) => {
      const last = item.points[item.points.length - 1]
      return `${item.label} ${last?.value.toFixed(1) ?? 0} ${unit}`
    })
    .join(', ')}; max ${maxValue.toFixed(1)} ${unit}`

  return (
    <figure className="chart">
      <figcaption>{title}</figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={summary}>
        <title>{summary}</title>
        <line
          x1={padding}
          y1={height - padding}
          x2={width - padding}
          y2={height - padding}
          className="chart-axis"
        />
        {series.map((item) => (
          <path
            key={item.label}
            d={item.points
              .map(
                (point, index) =>
                  `${index === 0 ? 'M' : 'L'}${x(point.timeMs).toFixed(1)},${y(point.value).toFixed(1)}`,
              )
              .join(' ')}
            fill="none"
            stroke={item.color}
            strokeWidth={2}
          />
        ))}
      </svg>
      <ul className="chart-legend">
        {series.map((item) => (
          <li key={item.label}>
            <span className="chart-swatch" style={{ background: item.color }} aria-hidden="true" />
            {item.label}
          </li>
        ))}
      </ul>
    </figure>
  )
}
