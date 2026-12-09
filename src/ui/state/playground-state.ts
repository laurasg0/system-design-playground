import { SCENARIO_LIMITS, type RunResult, type ScenarioConfig } from '../../engine'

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
  readonly runs: readonly RunResult[]
}

export const initialPlaygroundState: PlaygroundState = {
  step: 'objective',
  hypothesis: '',
  config: DEFAULT_SCENARIO,
  result: undefined,
  runs: [],
}

export type ParamField =
  | 'arrivalRatePerSecond'
  | 'horizonMs'
  | 'seed'
  | 'api.servers'
  | 'api.serviceMeanMs'
  | 'api.capacity'
  | 'db.servers'
  | 'db.serviceMeanMs'
  | 'db.capacity'

export function withParam(
  config: ScenarioConfig,
  field: ParamField,
  value: number,
): ScenarioConfig | undefined {
  if (!Number.isFinite(value)) {
    return undefined
  }
  switch (field) {
    case 'arrivalRatePerSecond':
      return value > 0 && value <= SCENARIO_LIMITS.arrivalRatePerSecond
        ? { ...config, arrivalRatePerSecond: value }
        : undefined
    case 'horizonMs':
      return value > 0 && value <= SCENARIO_LIMITS.horizonMs
        ? { ...config, horizonMs: value }
        : undefined
    case 'seed':
      return Number.isInteger(value) && value >= 0 && value <= 2 ** 31 - 1
        ? { ...config, seed: value }
        : undefined
    case 'api.servers':
      return isServers(value, config.api.capacity)
        ? { ...config, api: { ...config.api, servers: value } }
        : undefined
    case 'api.serviceMeanMs':
      return value > 0 && value <= SCENARIO_LIMITS.serviceMeanMs
        ? { ...config, api: { ...config.api, serviceMeanMs: value } }
        : undefined
    case 'api.capacity':
      return isCapacity(value, config.api.servers)
        ? { ...config, api: { ...config.api, capacity: value } }
        : undefined
    case 'db.servers':
      return isServers(value, config.db.capacity)
        ? { ...config, db: { ...config.db, servers: value } }
        : undefined
    case 'db.serviceMeanMs':
      return value > 0 && value <= SCENARIO_LIMITS.serviceMeanMs
        ? { ...config, db: { ...config.db, serviceMeanMs: value } }
        : undefined
    case 'db.capacity':
      return isCapacity(value, config.db.servers)
        ? { ...config, db: { ...config.db, capacity: value } }
        : undefined
  }
}

function isServers(value: number, capacity: number): boolean {
  return (
    Number.isInteger(value) && value >= 1 && value <= SCENARIO_LIMITS.servers && value <= capacity
  )
}

function isCapacity(value: number, servers: number): boolean {
  return Number.isInteger(value) && value >= servers && value <= SCENARIO_LIMITS.capacity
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
      return {
        ...state,
        result: action.result,
        runs: [...state.runs, action.result].slice(-10),
        step: 'observe',
      }
  }
}
