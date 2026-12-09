import { describe, expect, it } from 'vitest'
import { runScenario } from '../../engine'
import {
  DEFAULT_SCENARIO,
  GUIDED_STEPS,
  initialPlaygroundState,
  playgroundReducer,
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
})
