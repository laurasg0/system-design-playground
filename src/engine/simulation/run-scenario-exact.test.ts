import { describe, expect, it } from 'vitest'
import {
  runScenario,
  type RandomSource,
  type ScenarioConfig,
  type StreamFactory,
} from './run-scenario'

const FAR_FUTURE = 1 - 1e-9
const SAME_DRAW = 0.5

function rawFor(targetMs: number, meanMs: number): number {
  return 1 - Math.exp(-targetMs / meanMs)
}

function sequence(values: readonly number[]): () => number {
  let index = 0
  return () => {
    if (index >= values.length) {
      throw new Error('injected sequence exhausted')
    }
    return values[index++]
  }
}

function injected(streams: Partial<Record<RandomSource, readonly number[]>>): StreamFactory {
  return (_seed, source) => {
    const values = streams[source]
    if (values === undefined) {
      throw new Error(`no injected sequence for source ${source}`)
    }
    return sequence(values)
  }
}

describe('runScenario with injected sequences', () => {
  it('matches a hand-computed single request', () => {
    const config: ScenarioConfig = {
      arrivalRatePerSecond: 10,
      horizonMs: 1000,
      seed: 1,
      api: { servers: 1, serviceMeanMs: 50, capacity: 10 },
      db: { servers: 1, serviceMeanMs: 200, capacity: 10 },
    }
    const result = runScenario(config, {
      streamFactory: injected({
        arrival: [rawFor(100, 100), FAR_FUTURE],
        'api-service': [rawFor(50, 50)],
        'db-service': [rawFor(200, 200)],
      }),
    })

    expect(result.metrics.generated).toBe(1)
    expect(result.metrics.completed).toBe(1)
    expect(result.metrics.rejected).toBe(0)
    expect(result.metrics.pending).toBe(0)
    expect(result.metrics.latency.meanMs).toBeCloseTo(250, 6)
    expect(result.metrics.api.utilization).toBeCloseTo(0.05, 6)
    expect(result.metrics.db.utilization).toBeCloseTo(0.2, 6)

    const generated = result.events.find((entry) => entry.event.kind === 'request-generated')
    const completed = result.events.find((entry) => entry.event.kind === 'request-completed')
    expect(generated?.time).toBeCloseTo(100, 6)
    expect(completed?.time).toBeCloseTo(350, 6)
  })

  it('matches a hand-computed queueing and rejection scenario', () => {
    const config: ScenarioConfig = {
      arrivalRatePerSecond: 20,
      horizonMs: 300,
      seed: 2,
      api: { servers: 1, serviceMeanMs: 100, capacity: 2 },
      db: { servers: 1, serviceMeanMs: 50, capacity: 2 },
    }
    const result = runScenario(config, {
      streamFactory: injected({
        arrival: [rawFor(10, 50), rawFor(10, 50), rawFor(10, 50), rawFor(10, 50), FAR_FUTURE],
        'api-service': [rawFor(100, 100), rawFor(100, 100)],
        'db-service': [rawFor(50, 50), rawFor(50, 50)],
      }),
    })

    expect(result.metrics.generated).toBe(4)
    expect(result.metrics.completed).toBe(2)
    expect(result.metrics.rejected).toBe(2)
    expect(result.metrics.pending).toBe(0)
    expect(result.metrics.rejectedByNode).toEqual({ api: 2, db: 0 })
    expect(result.metrics.latency.meanMs).toBeCloseTo(195, 6)
    expect(result.metrics.api.utilization).toBeCloseTo(2 / 3, 6)
    expect(result.metrics.api.meanQueue).toBeCloseTo(0.3, 6)
    expect(result.metrics.api.meanWaitMs).toBeCloseTo(45, 6)
    expect(result.metrics.db.utilization).toBeCloseTo(1 / 3, 6)
    expect(result.metrics.throughputPerSecond).toBeCloseTo(20 / 3, 6)
  })

  it('matches a hand-computed rejection at the DB', () => {
    const config: ScenarioConfig = {
      arrivalRatePerSecond: 10,
      horizonMs: 200,
      seed: 4,
      api: { servers: 1, serviceMeanMs: 50, capacity: 2 },
      db: { servers: 1, serviceMeanMs: 100, capacity: 1 },
    }
    const result = runScenario(config, {
      streamFactory: injected({
        arrival: [rawFor(10, 100), rawFor(10, 100), FAR_FUTURE],
        'api-service': [rawFor(50, 50), rawFor(50, 50)],
        'db-service': [rawFor(100, 100)],
      }),
    })

    expect(result.metrics.generated).toBe(2)
    expect(result.metrics.completed).toBe(1)
    expect(result.metrics.rejected).toBe(1)
    expect(result.metrics.rejectedByNode).toEqual({ api: 0, db: 1 })
    expect(result.metrics.pending).toBe(0)
    expect(result.metrics.latency.meanMs).toBeCloseTo(150, 6)
    expect(result.metrics.api.utilization).toBeCloseTo(0.5, 6)
    expect(result.metrics.db.utilization).toBeCloseTo(0.5, 6)
  })

  it('frees both nodes before same-instant arrivals when capacity equals servers', () => {
    const config: ScenarioConfig = {
      arrivalRatePerSecond: 10,
      horizonMs: 500,
      seed: 3,
      api: { servers: 1, serviceMeanMs: 100, capacity: 1 },
      db: { servers: 1, serviceMeanMs: 100, capacity: 1 },
    }
    const result = runScenario(config, {
      streamFactory: injected({
        arrival: [SAME_DRAW, SAME_DRAW, FAR_FUTURE],
        'api-service': [SAME_DRAW, SAME_DRAW],
        'db-service': [SAME_DRAW, SAME_DRAW],
      }),
    })

    expect(result.metrics.generated).toBe(2)
    expect(result.metrics.completed).toBe(2)
    expect(result.metrics.api.rejected).toBe(0)
    expect(result.metrics.db.rejected).toBe(0)

    const second = result.events.filter((entry) => entry.event.requestId === 1)
    const dbArrival = second.find((entry) => entry.event.kind === 'db-arrival')
    const dbStart = second.find((entry) => entry.event.kind === 'db-service-start')
    expect(dbArrival).toBeDefined()
    expect(dbStart).toBeDefined()
    expect(dbStart!.time).toBe(dbArrival!.time)
  })
})
