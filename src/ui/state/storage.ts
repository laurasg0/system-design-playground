import { SCENARIO_LIMITS, type ScenarioConfig } from '../../engine'

const STORAGE_KEY = 'sdp.config'

export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export function saveConfig(store: KeyValueStore, config: ScenarioConfig): void {
  store.setItem(STORAGE_KEY, JSON.stringify(config))
}

export function loadConfig(store: KeyValueStore): ScenarioConfig | undefined {
  const raw = store.getItem(STORAGE_KEY)
  if (raw === null) {
    return undefined
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    return isScenarioConfig(parsed) ? parsed : undefined
  } catch {
    return undefined
  }
}

function isScenarioConfig(value: unknown): value is ScenarioConfig {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const candidate = value as Record<string, unknown>
  return (
    isPositiveWithin(candidate.arrivalRatePerSecond, SCENARIO_LIMITS.arrivalRatePerSecond) &&
    isPositiveWithin(candidate.horizonMs, SCENARIO_LIMITS.horizonMs) &&
    Number.isInteger(candidate.seed) &&
    (candidate.seed as number) >= 0 &&
    isNode(candidate.api) &&
    isNode(candidate.db)
  )
}

function isNode(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const node = value as Record<string, unknown>
  const servers = node.servers
  const capacity = node.capacity
  return (
    Number.isInteger(servers) &&
    (servers as number) >= 1 &&
    (servers as number) <= SCENARIO_LIMITS.servers &&
    Number.isInteger(capacity) &&
    (capacity as number) >= (servers as number) &&
    (capacity as number) <= SCENARIO_LIMITS.capacity &&
    isPositiveWithin(node.serviceMeanMs, SCENARIO_LIMITS.serviceMeanMs)
  )
}

function isPositiveWithin(value: unknown, max: number): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= max
}
