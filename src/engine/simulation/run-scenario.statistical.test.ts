import { describe, expect, it } from 'vitest'
import { meanConfidenceInterval, required } from '../testing/statistics'
import { runScenario, type ScenarioConfig } from './run-scenario'

const RUNS = 10
const HORIZON_MS = 600_000

describe('runScenario controlled pipeline', () => {
  it('converges to the bottleneck capacity under overload', () => {
    const base: ScenarioConfig = {
      arrivalRatePerSecond: 50,
      horizonMs: HORIZON_MS,
      seed: 0,
      api: { servers: 4, serviceMeanMs: 20, capacity: 50 },
      db: { servers: 1, serviceMeanMs: 500, capacity: 10 },
    }
    const runs = Array.from({ length: RUNS }, (_, index) =>
      runScenario({ ...base, seed: 200 + index }),
    )
    const dbCapacity = 1000 / 500

    const throughput = meanConfidenceInterval(
      runs.map((run) => required(run.metrics.throughputPerSecond)),
    )
    const dbUtilization = meanConfidenceInterval(
      runs.map((run) => required(run.metrics.db.utilization)),
    )
    const apiUtilization = meanConfidenceInterval(
      runs.map((run) => required(run.metrics.api.utilization)),
    )

    expect(throughput.mean).toBeGreaterThan(0.95 * dbCapacity)
    expect(throughput.mean).toBeLessThan(1.05 * dbCapacity)
    expect(dbUtilization.mean).toBeGreaterThan(0.95)
    expect(apiUtilization.mean).toBeLessThan(dbUtilization.mean)
  })
})
