import { describe, expect, it } from 'vitest'
import { runScenario } from '../../engine'
import { DEFAULT_SCENARIO } from '../state/playground-state'
import { eventNode, filterEvents } from './event-filters'

const result = runScenario({
  ...DEFAULT_SCENARIO,
  db: { servers: 1, serviceMeanMs: 300, capacity: 1 },
})

describe('filterEvents', () => {
  it('filters by event kind', () => {
    const rejected = filterEvents(result.events, { kind: 'db-rejected' })
    expect(rejected.length).toBeGreaterThan(0)
    expect(rejected.every((entry) => entry.event.kind === 'db-rejected')).toBe(true)
  })

  it('filters by node', () => {
    const dbEntries = filterEvents(result.events, { node: 'db' })
    expect(dbEntries.length).toBeGreaterThan(0)
    expect(dbEntries.every((entry) => eventNode(entry.event) === 'db')).toBe(true)
  })

  it('filters by request and time range', () => {
    const byRequest = filterEvents(result.events, { requestId: 0 })
    expect(byRequest.every((entry) => entry.event.requestId === 0)).toBe(true)
    const ranged = filterEvents(result.events, { fromMs: 500, toMs: 1500 })
    expect(ranged.every((entry) => entry.time >= 500 && entry.time <= 1500)).toBe(true)
    expect(ranged.length).toBeLessThan(result.events.length)
  })

  it('combines filters', () => {
    const combined = filterEvents(result.events, { kind: 'db-service-start', node: 'db' })
    expect(combined.length).toBeGreaterThan(0)
    expect(combined.every((entry) => eventNode(entry.event) === 'db')).toBe(true)
  })
})
