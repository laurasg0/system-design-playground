import { describe, expect, it } from 'vitest'
import { runScenario } from '../../engine'
import { DEFAULT_SCENARIO } from '../state/playground-state'
import { downsample, latencySeries, queueSeries } from './series'

const result = runScenario(DEFAULT_SCENARIO)

describe('series derived from the event registry', () => {
  it('keeps queue lengths non-negative and consistent with the final metrics', () => {
    for (const node of ['api', 'db'] as const) {
      const points = queueSeries(result.events, node)
      expect(points.every((point) => point.value >= 0)).toBe(true)
      expect(points[points.length - 1].value).toBe(result.metrics[node].queueLength)
    }
  })

  it('has one latency sample per completed request, all positive', () => {
    const points = latencySeries(result.events)
    expect(points).toHaveLength(result.metrics.completed)
    expect(points.every((point) => point.value > 0)).toBe(true)
  })

  it('caps the number of chart points', () => {
    const points = latencySeries(result.events)
    expect(downsample(points, 5).length).toBeLessThanOrEqual(5)
    const small = points.slice(0, 100)
    expect(downsample(small)).toEqual(small)
  })
})
