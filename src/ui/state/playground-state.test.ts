import { describe, expect, it } from 'vitest'
import { runScenario } from '../../engine'
import {
  DEFAULT_SCENARIO,
  GUIDED_STEPS,
  initialPlaygroundState,
  playgroundReducer,
  withParam,
} from './playground-state'

describe('playgroundReducer', () => {
  it('advances and goes back through the guided steps', () => {
    let state = playgroundReducer(initialPlaygroundState, { type: 'next' })
    expect(state.step).toBe('hypothesis')
    state = playgroundReducer(state, { type: 'previous' })
    expect(state.step).toBe('objective')
  })

  it('does not move beyond the first or last step', () => {
    expect(playgroundReducer(initialPlaygroundState, { type: 'previous' }).step).toBe('objective')
    const last = GUIDED_STEPS[GUIDED_STEPS.length - 1]
    let state = { ...initialPlaygroundState, step: last }
    state = playgroundReducer(state, { type: 'next' })
    expect(state.step).toBe(last)
  })

  it('stores the hypothesis', () => {
    const state = playgroundReducer(initialPlaygroundState, {
      type: 'set-hypothesis',
      hypothesis: 'La base de datos será el cuello de botella',
    })
    expect(state.hypothesis).toBe('La base de datos será el cuello de botella')
  })

  it('clears the result when the configuration changes', () => {
    const withResult = playgroundReducer(initialPlaygroundState, {
      type: 'run-completed',
      result: runScenario(DEFAULT_SCENARIO),
    })
    expect(withResult.result).toBeDefined()
    const changed = playgroundReducer(withResult, {
      type: 'set-config',
      config: { ...DEFAULT_SCENARIO, arrivalRatePerSecond: 50 },
    })
    expect(changed.result).toBeUndefined()
  })

  it('stores the run result and jumps to observe', () => {
    const result = runScenario(DEFAULT_SCENARIO)
    const state = playgroundReducer(initialPlaygroundState, { type: 'run-completed', result })
    expect(state.result).toBe(result)
    expect(state.step).toBe('observe')
  })

  it('keeps a run history for comparison across configuration changes', () => {
    const first = runScenario(DEFAULT_SCENARIO)
    const second = runScenario({ ...DEFAULT_SCENARIO, arrivalRatePerSecond: 40 })
    let state = playgroundReducer(initialPlaygroundState, { type: 'run-completed', result: first })
    state = playgroundReducer(state, { type: 'run-completed', result: second })
    expect(state.runs).toHaveLength(2)
    state = playgroundReducer(state, {
      type: 'set-config',
      config: { ...DEFAULT_SCENARIO, seed: 7 },
    })
    expect(state.result).toBeUndefined()
    expect(state.runs).toHaveLength(2)
  })
})

describe('withParam', () => {
  it('applies a valid change', () => {
    const next = withParam(DEFAULT_SCENARIO, 'arrivalRatePerSecond', 35)
    expect(next?.arrivalRatePerSecond).toBe(35)
  })

  it('rejects values outside the MVP limits', () => {
    expect(withParam(DEFAULT_SCENARIO, 'arrivalRatePerSecond', 0)).toBeUndefined()
    expect(withParam(DEFAULT_SCENARIO, 'arrivalRatePerSecond', 1001)).toBeUndefined()
    expect(withParam(DEFAULT_SCENARIO, 'horizonMs', 600_001)).toBeUndefined()
  })

  it('rejects non-integer servers and capacity below servers', () => {
    expect(withParam(DEFAULT_SCENARIO, 'api.servers', 1.5)).toBeUndefined()
    expect(withParam(DEFAULT_SCENARIO, 'api.capacity', 1)).toBeUndefined()
    expect(withParam(DEFAULT_SCENARIO, 'api.capacity', 20)?.api.capacity).toBe(20)
  })

  it('rejects raising servers above the current capacity', () => {
    const tight = { ...DEFAULT_SCENARIO, api: { servers: 2, serviceMeanMs: 20, capacity: 2 } }
    expect(withParam(tight, 'api.servers', 3)).toBeUndefined()
    expect(withParam(tight, 'api.servers', 2)?.api.servers).toBe(2)
  })
})
