import { describe, expect, it } from 'vitest'
import { runScenario } from '../../engine'
import { compareRuns } from './comparison'
import { DEFAULT_SCENARIO } from './playground-state'

describe('compareRuns', () => {
  it('computes deltas between two runs', () => {
    const baseline = runScenario(DEFAULT_SCENARIO)
    const candidate = runScenario({ ...DEFAULT_SCENARIO, arrivalRatePerSecond: 40 })
    const comparison = compareRuns(baseline, candidate)
    const completed = comparison.rows.find((row) => row.id === 'completed')
    expect(completed?.delta).toBe(candidate.metrics.completed - baseline.metrics.completed)
    expect(comparison.warnings).not.toContain('multiple-parameters')
  })

  it('warns when several parameters changed at once', () => {
    const baseline = runScenario(DEFAULT_SCENARIO)
    const candidate = runScenario({
      ...DEFAULT_SCENARIO,
      arrivalRatePerSecond: 40,
      db: { ...DEFAULT_SCENARIO.db, servers: 2 },
    })
    expect(compareRuns(baseline, candidate).warnings).toContain('multiple-parameters')
  })

  it('warns about different seeds and partial runs', () => {
    const baseline = runScenario(DEFAULT_SCENARIO)
    const differentSeed = runScenario({ ...DEFAULT_SCENARIO, seed: 7 })
    expect(compareRuns(baseline, differentSeed).warnings).toContain('different-seed')

    const partial = runScenario(DEFAULT_SCENARIO, { maxEvents: 50 })
    expect(compareRuns(baseline, partial).warnings).toContain('partial-vs-complete')
  })

  it('reports unavailable values instead of zero', () => {
    const empty = runScenario({ ...DEFAULT_SCENARIO, arrivalRatePerSecond: 0.001, horizonMs: 1 })
    const comparison = compareRuns(empty, empty)
    const latency = comparison.rows.find((row) => row.id === 'meanLatency')
    expect(latency?.baseline).toBeUndefined()
    expect(latency?.delta).toBeUndefined()
  })
})
