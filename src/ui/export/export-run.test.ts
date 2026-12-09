import { describe, expect, it } from 'vitest'
import { runScenario } from '../../engine'
import { DEFAULT_SCENARIO } from '../state/playground-state'
import { exportRun, MODEL_VERSION, SCHEMA_VERSION } from './export-run'

const run = runScenario(DEFAULT_SCENARIO)
const exportedAt = '2026-12-09T00:00:00.000Z'

describe('exportRun', () => {
  it('includes identity, parameters, seed, metrics and termination state', () => {
    const exported = exportRun(run, { exportedAt, hypothesis: 'La BD será el cuello' })
    expect(exported.schemaVersion).toBe(SCHEMA_VERSION)
    expect(exported.modelVersion).toBe(MODEL_VERSION)
    expect(exported.exportedAt).toBe(exportedAt)
    expect(exported.params.seed).toBe(DEFAULT_SCENARIO.seed)
    expect(exported.params.horizonMs).toBe(DEFAULT_SCENARIO.horizonMs)
    expect(exported.hypothesis).toBe('La BD será el cuello')
    expect(exported.status).toEqual({ state: 'completed' })
    expect(exported.metrics.completed).toBe(run.metrics.completed)
  })

  it('excludes the full event registry by default', () => {
    const exported = exportRun(run, { exportedAt })
    expect(exported.events.included).toBe(false)
    expect(exported.events.count).toBe(run.events.length)
    expect(exported.events.entries).toBeUndefined()
  })

  it('includes the event registry only when asked', () => {
    const exported = exportRun(run, { exportedAt, includeEvents: true })
    expect(exported.events.included).toBe(true)
    expect(exported.events.entries).toEqual(run.events)
  })

  it('survives a JSON round-trip', () => {
    const exported = exportRun(run, { exportedAt })
    expect(JSON.parse(JSON.stringify(exported))).toEqual(exported)
  })
})
