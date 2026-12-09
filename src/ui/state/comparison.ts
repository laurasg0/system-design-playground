import type { RunResult, ScenarioConfig } from '../../engine'
import type { MetricId } from '../metrics/explanations'

export type ComparisonMetricId = MetricId | 'endToEndWait'

export interface ComparisonRow {
  readonly id: ComparisonMetricId
  readonly baseline: number | undefined
  readonly candidate: number | undefined
  readonly delta: number | undefined
}

export type ComparisonWarning = 'multiple-parameters' | 'different-seed' | 'partial-vs-complete'

export interface Comparison {
  readonly rows: readonly ComparisonRow[]
  readonly warnings: readonly ComparisonWarning[]
}

const METRIC_IDS: readonly ComparisonMetricId[] = [
  'completed',
  'rejected',
  'pending',
  'meanLatency',
  'p95Latency',
  'throughput',
  'rejectionRate',
  'endToEndWait',
]

export function compareRuns(baseline: RunResult, candidate: RunResult): Comparison {
  const warnings: ComparisonWarning[] = []
  if (changedParameterCount(baseline.config, candidate.config) > 1) {
    warnings.push('multiple-parameters')
  }
  if (baseline.config.seed !== candidate.config.seed) {
    warnings.push('different-seed')
  }
  if (baseline.partial !== candidate.partial) {
    warnings.push('partial-vs-complete')
  }
  return {
    rows: METRIC_IDS.map((id) => {
      const baselineValue = metricOf(baseline, id)
      const candidateValue = metricOf(candidate, id)
      return {
        id,
        baseline: baselineValue,
        candidate: candidateValue,
        delta:
          baselineValue !== undefined && candidateValue !== undefined
            ? candidateValue - baselineValue
            : undefined,
      }
    }),
    warnings,
  }
}

export function changedParameterCount(a: ScenarioConfig, b: ScenarioConfig): number {
  const pairs: readonly (readonly [number, number])[] = [
    [a.arrivalRatePerSecond, b.arrivalRatePerSecond],
    [a.horizonMs, b.horizonMs],
    [a.seed, b.seed],
    [a.api.servers, b.api.servers],
    [a.api.serviceMeanMs, b.api.serviceMeanMs],
    [a.api.capacity, b.api.capacity],
    [a.db.servers, b.db.servers],
    [a.db.serviceMeanMs, b.db.serviceMeanMs],
    [a.db.capacity, b.db.capacity],
  ]
  return pairs.filter(([left, right]) => left !== right).length
}

function metricOf(run: RunResult, id: ComparisonMetricId): number | undefined {
  switch (id) {
    case 'completed':
      return run.metrics.completed
    case 'rejected':
      return run.metrics.rejected
    case 'pending':
      return run.metrics.pending
    case 'meanLatency':
      return run.metrics.latency.meanMs
    case 'p95Latency':
      return run.metrics.latency.p95Ms
    case 'throughput':
      return run.metrics.throughputPerSecond
    case 'rejectionRate':
      return run.metrics.rejectionRate
    case 'endToEndWait':
      return run.metrics.endToEndWaitMs
  }
}
