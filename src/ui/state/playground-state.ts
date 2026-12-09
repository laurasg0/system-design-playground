import type { RunResult, ScenarioConfig } from '../../engine'

export type GuidedStep =
  'objective' | 'hypothesis' | 'configure' | 'run' | 'observe' | 'compare' | 'reflect'

export const GUIDED_STEPS: readonly GuidedStep[] = [
  'objective',
  'hypothesis',
  'configure',
  'run',
  'observe',
  'compare',
  'reflect',
]

export const DEFAULT_SCENARIO: ScenarioConfig = {
  arrivalRatePerSecond: 20,
  horizonMs: 60_000,
  seed: 42,
  api: { servers: 2, serviceMeanMs: 20, capacity: 10 },
  db: { servers: 4, serviceMeanMs: 50, capacity: 20 },
}

export interface PlaygroundState {
  readonly step: GuidedStep
  readonly hypothesis: string
  readonly config: ScenarioConfig
  readonly result: RunResult | undefined
}

export const initialPlaygroundState: PlaygroundState = {
  step: 'objective',
  hypothesis: '',
  config: DEFAULT_SCENARIO,
  result: undefined,
}

export type PlaygroundAction =
  | { readonly type: 'next' }
  | { readonly type: 'previous' }
  | { readonly type: 'set-hypothesis'; readonly hypothesis: string }
  | { readonly type: 'set-config'; readonly config: ScenarioConfig }
  | { readonly type: 'run-completed'; readonly result: RunResult }

export function playgroundReducer(
  state: PlaygroundState,
  action: PlaygroundAction,
): PlaygroundState {
  switch (action.type) {
    case 'next': {
      const index = GUIDED_STEPS.indexOf(state.step)
      return { ...state, step: GUIDED_STEPS[Math.min(index + 1, GUIDED_STEPS.length - 1)] }
    }
    case 'previous': {
      const index = GUIDED_STEPS.indexOf(state.step)
      return { ...state, step: GUIDED_STEPS[Math.max(index - 1, 0)] }
    }
    case 'set-hypothesis':
      return { ...state, hypothesis: action.hypothesis }
    case 'set-config':
      return { ...state, config: action.config, result: undefined }
    case 'run-completed':
      return { ...state, result: action.result, step: 'observe' }
  }
}
