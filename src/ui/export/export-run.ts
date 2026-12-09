import type { LoggedEvent, RunResult, ScenarioConfig, SimulationEvent } from '../../engine'

export const SCHEMA_VERSION = 1
export const MODEL_VERSION = 'des-mmck-v1'

export interface ExportedEvents {
  readonly included: boolean
  readonly count: number
  readonly entries?: readonly LoggedEvent<SimulationEvent>[]
}

export interface ExportedRun {
  readonly schemaVersion: number
  readonly modelVersion: string
  readonly exportedAt: string
  readonly status: RunResult['status']
  readonly partial: boolean
  readonly simulatedMs: number
  readonly params: ScenarioConfig
  readonly hypothesis: string | undefined
  readonly metrics: RunResult['metrics']
  readonly events: ExportedEvents
}

export interface ExportOptions {
  readonly hypothesis?: string
  readonly includeEvents?: boolean
  readonly exportedAt?: string
}

export function exportRun(run: RunResult, options: ExportOptions = {}): ExportedRun {
  const includeEvents = options.includeEvents ?? false
  return {
    schemaVersion: SCHEMA_VERSION,
    modelVersion: MODEL_VERSION,
    exportedAt: options.exportedAt ?? new Date().toISOString(),
    status: run.status,
    partial: run.partial,
    simulatedMs: run.simulatedMs,
    params: run.config,
    hypothesis: options.hypothesis,
    metrics: run.metrics,
    events: includeEvents
      ? { included: true, count: run.events.length, entries: run.events }
      : { included: false, count: run.events.length },
  }
}
