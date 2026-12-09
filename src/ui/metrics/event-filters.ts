import type { LoggedEvent, SimulationEvent } from '../../engine'

export interface EventFilters {
  readonly kind?: SimulationEvent['kind']
  readonly node?: 'api' | 'db'
  readonly requestId?: number
  readonly fromMs?: number
  readonly toMs?: number
}

export function eventNode(event: SimulationEvent): 'api' | 'db' | undefined {
  switch (event.kind) {
    case 'api-service-start':
    case 'api-service-end':
    case 'api-rejected':
      return 'api'
    case 'db-arrival':
    case 'db-service-start':
    case 'db-service-end':
    case 'db-rejected':
      return 'db'
    default:
      return undefined
  }
}

export function filterEvents(
  events: readonly LoggedEvent<SimulationEvent>[],
  filters: EventFilters,
): readonly LoggedEvent<SimulationEvent>[] {
  return events.filter((entry) => {
    const event = entry.event
    if (filters.kind !== undefined && event.kind !== filters.kind) {
      return false
    }
    if (filters.node !== undefined && eventNode(event) !== filters.node) {
      return false
    }
    if (filters.requestId !== undefined && event.requestId !== filters.requestId) {
      return false
    }
    if (filters.fromMs !== undefined && entry.time < filters.fromMs) {
      return false
    }
    if (filters.toMs !== undefined && entry.time > filters.toMs) {
      return false
    }
    return true
  })
}
