import { describe, expect, it } from 'vitest'
import { runScenario, type ScenarioConfig, type SimulationEvent } from './run-scenario'

const baseConfig: ScenarioConfig = {
  arrivalRatePerSecond: 20,
  horizonMs: 10_000,
  seed: 42,
  api: { servers: 2, serviceMeanMs: 20, capacity: 10 },
  db: { servers: 4, serviceMeanMs: 50, capacity: 20 },
}

describe('runScenario', () => {
  it('completes requests end to end with a traceable lifecycle', () => {
    const result = runScenario(baseConfig)

    expect(result.metrics.generated).toBeGreaterThan(0)
    expect(result.metrics.completed).toBeGreaterThan(0)
    expect(result.metrics.rejected).toBe(0)

    const firstCompleted = result.events.find((entry) => entry.event.kind === 'request-completed')
    expect(firstCompleted).toBeDefined()
    const requestId = firstCompleted!.event.requestId

    const kinds = result.events
      .filter((entry) => entry.event.requestId === requestId)
      .map((entry) => entry.event.kind)

    expect(kinds).toEqual([
      'request-generated',
      'api-service-start',
      'api-service-end',
      'db-arrival',
      'db-service-start',
      'db-service-end',
      'request-completed',
    ])
  })

  it('keeps the API serving while the DB is saturated and rejects at the DB', () => {
    const result = runScenario({
      ...baseConfig,
      db: { servers: 1, serviceMeanMs: 500, capacity: 1 },
    })

    expect(result.metrics.rejectedByNode.db).toBeGreaterThan(0)
    expect(result.metrics.api.completed).toBeGreaterThan(result.metrics.db.completed)

    const rejectedAtDb = result.events.find((entry) => entry.event.kind === 'db-rejected')
    expect(rejectedAtDb).toBeDefined()
    const requestId = rejectedAtDb!.event.requestId
    const kinds = result.events
      .filter((entry) => entry.event.requestId === requestId)
      .map((entry) => entry.event.kind)
    expect(kinds).toContain('api-service-end')
    expect(kinds[kinds.length - 1]).toBe('db-rejected')
  })

  it('conserves requests across terminal states in every configuration', () => {
    const configs: ScenarioConfig[] = [
      baseConfig,
      { ...baseConfig, db: { servers: 1, serviceMeanMs: 500, capacity: 1 } },
      {
        ...baseConfig,
        arrivalRatePerSecond: 50,
        api: { servers: 1, serviceMeanMs: 100, capacity: 1 },
      },
    ]
    for (const config of configs) {
      const { metrics } = runScenario(config)
      expect(metrics.generated).toBe(metrics.completed + metrics.rejected + metrics.pending)
      expect(metrics.pending).toBe(
        metrics.api.inService +
          metrics.api.queueLength +
          metrics.db.inService +
          metrics.db.queueLength,
      )
    }
  })

  it('gives every request exactly one terminal outcome', () => {
    const result = runScenario({
      ...baseConfig,
      db: { servers: 1, serviceMeanMs: 500, capacity: 1 },
    })
    const terminal = new Map<number, string[]>()
    for (const entry of result.events) {
      const kind = entry.event.kind
      if (kind === 'request-completed' || kind === 'api-rejected' || kind === 'db-rejected') {
        const outcomes = terminal.get(entry.event.requestId) ?? []
        outcomes.push(kind)
        terminal.set(entry.event.requestId, outcomes)
      }
    }
    expect(terminal.size).toBe(result.metrics.completed + result.metrics.rejected)
    for (const [requestId, outcomes] of terminal) {
      expect(outcomes).toHaveLength(1)
      const kinds = result.events
        .filter((entry) => entry.event.requestId === requestId)
        .map((entry) => entry.event.kind)
      expect(kinds[kinds.length - 1]).toBe(outcomes[0])
    }
  })

  it('is reproducible with the same seed and differs across seeds', () => {
    const first = runScenario(baseConfig)
    const second = runScenario(baseConfig)
    expect(second.metrics).toEqual(first.metrics)
    expect(second.events).toEqual(first.events)
    expect(runScenario({ ...baseConfig, seed: 43 }).metrics.latency.meanMs).not.toBe(
      first.metrics.latency.meanMs,
    )
  })

  it('rejects at the API when the API node is full', () => {
    const result = runScenario({
      ...baseConfig,
      arrivalRatePerSecond: 200,
      api: { servers: 1, serviceMeanMs: 100, capacity: 1 },
    })
    expect(result.metrics.rejectedByNode.api).toBeGreaterThan(0)
  })

  it('processes all service ends at an instant before any arrival at that instant', () => {
    const result = runScenario({
      ...baseConfig,
      db: { servers: 1, serviceMeanMs: 500, capacity: 1 },
    })
    const byTime = new Map<number, SimulationEvent['kind'][]>()
    for (const entry of result.events) {
      const kinds = byTime.get(entry.time) ?? []
      kinds.push(entry.event.kind)
      byTime.set(entry.time, kinds)
    }
    const serviceEnds = new Set(['api-service-end', 'db-service-end'])
    const arrivals = new Set(['request-generated', 'db-arrival'])
    for (const kinds of byTime.values()) {
      const lastServiceEnd = kinds.findLastIndex((kind) => serviceEnds.has(kind))
      const firstArrival = kinds.findIndex((kind) => arrivals.has(kind))
      if (lastServiceEnd !== -1 && firstArrival !== -1) {
        expect(lastServiceEnd).toBeLessThan(firstArrival)
      }
    }
  })

  it('reports unavailable metrics as undefined instead of zero', () => {
    const result = runScenario({ ...baseConfig, arrivalRatePerSecond: 0.001, horizonMs: 1 })
    expect(result.metrics.generated).toBe(0)
    expect(result.metrics.latency.meanMs).toBeUndefined()
    expect(result.metrics.rejectionRate).toBeUndefined()
    expect(result.metrics.throughputPerSecond).toBe(0)
  })
})

describe('runScenario limits and states', () => {
  it('completes at the horizon by default', () => {
    const result = runScenario(baseConfig)
    expect(result.status).toEqual({ state: 'completed' })
    expect(result.partial).toBe(false)
    expect(result.simulatedMs).toBe(baseConfig.horizonMs)
  })

  it('interrupts at the event budget and never reports it as completed', () => {
    const result = runScenario(baseConfig, { maxEvents: 50 })
    expect(result.status).toEqual({ state: 'interrupted', reason: 'event-budget', limit: 50 })
    expect(result.partial).toBe(true)
    expect(result.events.length).toBeGreaterThanOrEqual(50)
    expect(result.simulatedMs).toBeLessThan(baseConfig.horizonMs)
  })

  it('interrupts at the request budget', () => {
    const result = runScenario(baseConfig, { maxRequests: 10 })
    expect(result.status).toEqual({ state: 'interrupted', reason: 'request-budget', limit: 10 })
    expect(result.metrics.generated).toBe(10)
    expect(result.partial).toBe(true)
  })

  it('cancels immediately with an already aborted signal', () => {
    const result = runScenario(baseConfig, { signal: AbortSignal.abort() })
    expect(result.status).toEqual({ state: 'cancelled' })
    expect(result.simulatedMs).toBe(0)
    expect(result.events).toHaveLength(0)
    expect(result.metrics.throughputPerSecond).toBeUndefined()
  })

  it('stops when the signal is aborted mid-run', () => {
    let checks = 0
    const signal = {
      get aborted() {
        checks += 1
        return checks > 5
      },
    } as AbortSignal
    const result = runScenario(baseConfig, { signal })
    expect(result.status).toEqual({ state: 'cancelled' })
    expect(result.partial).toBe(true)
    expect(result.events.length).toBeGreaterThan(0)
    expect(result.simulatedMs).toBeLessThan(baseConfig.horizonMs)
  })

  it('uses the effective simulated time as the metrics window, not the horizon', () => {
    const result = runScenario(baseConfig, { maxEvents: 100 })
    expect(result.simulatedMs).toBeLessThan(baseConfig.horizonMs)
    expect(result.simulatedMs).toBe(result.events[result.events.length - 1].time)
    expect(result.metrics.throughputPerSecond).toBeGreaterThan(
      (result.metrics.completed * 1000) / baseConfig.horizonMs,
    )
  })

  it('stops at the horizon and leaves unprocessed requests pending', () => {
    const result = runScenario({
      ...baseConfig,
      arrivalRatePerSecond: 200,
      api: { servers: 1, serviceMeanMs: 100, capacity: 5 },
      db: { servers: 1, serviceMeanMs: 200, capacity: 5 },
    })
    expect(result.events.every((entry) => entry.time <= baseConfig.horizonMs)).toBe(true)
    expect(result.metrics.pending).toBeGreaterThan(0)
  })

  it('rejects configurations beyond the MVP limits', () => {
    expect(() => runScenario({ ...baseConfig, horizonMs: 600_001 })).toThrow(RangeError)
    expect(() => runScenario({ ...baseConfig, arrivalRatePerSecond: 1001 })).toThrow(RangeError)
    expect(() => runScenario({ ...baseConfig, api: { ...baseConfig.api, servers: 65 } })).toThrow(
      RangeError,
    )
    expect(() => runScenario(baseConfig, { maxEvents: 0 })).toThrow(RangeError)
  })

  it('matches a frozen golden result for a fixed seed', () => {
    const result = runScenario(baseConfig, { maxRequests: 5 })

    expect(result.simulatedMs).toBeCloseTo(254.963977, 6)
    expect(result.metrics.generated).toBe(5)
    expect(result.metrics.completed).toBe(4)
    expect(result.metrics.rejected).toBe(0)
    expect(result.metrics.pending).toBe(1)
    expect(result.metrics.latency.samples).toBe(4)
    expect(result.metrics.latency.meanMs).toBeCloseTo(53.667338, 6)
    expect(result.metrics.latency.p50Ms).toBeCloseTo(51.324153, 6)
    expect(result.metrics.latency.p95Ms).toBeCloseTo(63.919375, 6)
    expect(result.metrics.latency.p99Ms).toBeCloseTo(63.919375, 6)
    expect(result.metrics.throughputPerSecond).toBeCloseTo(15.688491, 6)
    expect(result.metrics.api.utilization).toBeCloseTo(0.180735, 6)
    expect(result.metrics.db.utilization).toBeCloseTo(0.135558, 6)
  })
})
