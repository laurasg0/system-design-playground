import type { RunResult } from '../../engine'
import { useI18n } from '../i18n/i18n'
import { METRIC_EXPLANATIONS, type MetricId } from '../metrics/explanations'
import { downsample, latencySeries, queueSeries } from '../metrics/series'
import { LineChart } from './LineChart'

interface MetricItem {
  readonly id: MetricId
  readonly label: string
  readonly value: string
}

export function MetricsPanel({ result }: { readonly result: RunResult }) {
  const { t, locale } = useI18n()
  const { metrics } = result

  const items: readonly MetricItem[] = [
    { id: 'completed', label: t('metricCompleted'), value: String(metrics.completed) },
    { id: 'rejected', label: t('metricRejected'), value: String(metrics.rejected) },
    { id: 'pending', label: t('metricPending'), value: String(metrics.pending) },
    {
      id: 'meanLatency',
      label: t('metricMeanLatency'),
      value: formatNumber(metrics.latency.meanMs, ' ms', t('unavailable')),
    },
    {
      id: 'p95Latency',
      label: 'p95',
      value: formatNumber(metrics.latency.p95Ms, ' ms', t('unavailable')),
    },
    {
      id: 'throughput',
      label: t('metricThroughput'),
      value: formatNumber(metrics.throughputPerSecond, ' req/s', t('unavailable')),
    },
    {
      id: 'rejectionRate',
      label: t('metricRejectionRate'),
      value:
        metrics.rejectionRate === undefined
          ? t('unavailable')
          : `${Math.round(metrics.rejectionRate * 100)} %`,
    },
  ]

  return (
    <section className="metrics-panel" aria-label={t('metricsTitle')}>
      <h2 className="section-title">{t('metricsTitle')}</h2>
      <dl className="metric-cards">
        {items.map((item) => {
          const explanation = METRIC_EXPLANATIONS[locale][item.id]
          return (
            <div className="metric-card" key={item.id}>
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
              <details className="metric-explanation">
                <summary>{t('metricExplanation')}</summary>
                <p>{explanation.definition}</p>
                <p className="hint">{explanation.interpretation}</p>
                <p className="metric-formula">{explanation.formula}</p>
              </details>
            </div>
          )
        })}
      </dl>
      <div className="charts">
        <LineChart
          title={t('chartQueue')}
          durationMs={result.simulatedMs}
          unit={t('unitRequests')}
          emptyLabel={t('unavailable')}
          series={[
            {
              label: 'API',
              points: downsample(queueSeries(result.events, 'api')),
              color: 'var(--info)',
            },
            {
              label: t('nodeDb'),
              points: downsample(queueSeries(result.events, 'db')),
              color: 'var(--accent)',
            },
          ]}
        />
        <LineChart
          title={t('chartLatency')}
          durationMs={result.simulatedMs}
          unit="ms"
          emptyLabel={t('unavailable')}
          series={[
            {
              label: t('metricMeanLatency'),
              points: downsample(latencySeries(result.events)),
              color: 'var(--warning)',
            },
          ]}
        />
      </div>
    </section>
  )
}

function formatNumber(value: number | undefined, suffix: string, unavailable: string): string {
  return value === undefined ? unavailable : `${value.toFixed(1)}${suffix}`
}
