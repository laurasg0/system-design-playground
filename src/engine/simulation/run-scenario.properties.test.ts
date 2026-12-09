import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import type { ResourceNodeConfig } from '../node/resource-node'
import { runScenario, type ScenarioConfig, type SimulationEvent } from './run-scenario'

const nodeArb: fc.Arbitrary<ResourceNodeConfig> = fc
  .record({
    servers: fc.integer({ min: 1, max: 4 }),
    serviceMeanMs: fc.double({ min: 1, max: 500, noNaN: true, noDefaultInfinity: true }),
    extraQueue: fc.integer({ min: 0, max: 6 }),
  })
  .map(({ servers, serviceMeanMs, extraQueue }) => ({
    servers,
    serviceMeanMs,
    capacity: servers + extraQueue,
  }))

const configArb: fc.Arbitrary<ScenarioConfig> = fc.record({
  arrivalRatePerSecond: fc.double({ min: 0.5, max: 100, noNaN: true, noDefaultInfinity: true }),
  horizonMs: fc.integer({ min: 50, max: 2000 }),
  seed: fc.integer({ min: 0, max: 2 ** 31 - 1 }),
  api: nodeArb,
  db: nodeArb,
})

const options = { seed: 42, numRuns: 100 } as const

function isArrival(event: SimulationEvent): boolean {
  return event.kind === 'request-generated' || event.kind === 'db-arrival'
}

function isTerminal(event: SimulationEvent): boolean {
  return (
    event.kind === 'request-completed' ||
    event.kind === 'api-rejected' ||
    event.kind === 'db-rejected'
  )
}

describe('runScenario properties', () => {
  it('conserves every request across terminal states', () => {
    fc.assert(
      fc.property(configArb, (config) => {
        const { metrics } = runScenario(config)
        expect(metrics.generated).toBe(metrics.completed + metrics.rejected + metrics.pending)
        expect(metrics.pending).toBe(
          metrics.api.inService +
            metrics.api.queueLength +
            metrics.db.inService +
            metrics.db.queueLength,
        )
      }),
      options,
    )
  })

  it('never reports negative or out-of-range metrics', () => {
    fc.assert(
      fc.property(configArb, (config) => {
        const { metrics } = runScenario(config)
        const nonNegative = (value: number) => expect(value).toBeGreaterThanOrEqual(0)
        if (metrics.latency.meanMs !== undefined) nonNegative(metrics.latency.meanMs)
        if (metrics.endToEndWaitMs !== undefined) nonNegative(metrics.endToEndWaitMs)
        const { p50Ms, p95Ms, p99Ms } = metrics.latency
        if (metrics.latency.samples === 0) {
          expect(metrics.latency.meanMs).toBeUndefined()
          expect(p50Ms).toBeUndefined()
        } else {
          expect(p50Ms).toBeDefined()
          expect(p95Ms).toBeDefined()
          expect(p99Ms).toBeDefined()
        }
        if (p50Ms !== undefined && p95Ms !== undefined && p99Ms !== undefined) {
          expect(p50Ms).toBeLessThanOrEqual(p95Ms)
          expect(p95Ms).toBeLessThanOrEqual(p99Ms)
        }
        for (const node of [metrics.api, metrics.db]) {
          if (node.utilization !== undefined) {
            expect(node.utilization).toBeGreaterThanOrEqual(0)
            expect(node.utilization).toBeLessThanOrEqual(1)
          }
          if (node.meanQueue !== undefined) {
            expect(node.meanQueue).toBeGreaterThanOrEqual(0)
          }
          if (node.meanWaitMs !== undefined) {
            expect(node.meanWaitMs).toBeGreaterThanOrEqual(0)
          }
          if (node.meanServiceMs !== undefined) {
            expect(node.meanServiceMs).toBeGreaterThanOrEqual(0)
          }
        }
      }),
      options,
    )
  })

  it('respects server and capacity limits', () => {
    fc.assert(
      fc.property(configArb, (config) => {
        const { metrics } = runScenario(config)
        for (const [nodeConfig, node] of [
          [config.api, metrics.api],
          [config.db, metrics.db],
        ] as const) {
          expect(node.inService).toBeLessThanOrEqual(nodeConfig.servers)
          expect(node.queueLength).toBeLessThanOrEqual(nodeConfig.capacity - nodeConfig.servers)
          expect(node.maxQueue).toBeLessThanOrEqual(nodeConfig.capacity - nodeConfig.servers)
        }
      }),
      options,
    )
  })

  it('keeps event times non-decreasing and sequences monotonic', () => {
    fc.assert(
      fc.property(configArb, (config) => {
        const { events } = runScenario(config)
        for (let index = 1; index < events.length; index += 1) {
          expect(events[index].time).toBeGreaterThanOrEqual(events[index - 1].time)
          expect(events[index].sequence).toBeGreaterThan(events[index - 1].sequence)
        }
        expect(events.every((entry) => entry.time <= config.horizonMs)).toBe(true)
      }),
      options,
    )
  })

  it('gives every request at most one terminal state, always last', () => {
    fc.assert(
      fc.property(configArb, (config) => {
        const { events, metrics } = runScenario(config)
        const byRequest = new Map<number, SimulationEvent[]>()
        for (const entry of events) {
          const list = byRequest.get(entry.event.requestId) ?? []
          list.push(entry.event)
          byRequest.set(entry.event.requestId, list)
        }
        let terminals = 0
        for (const list of byRequest.values()) {
          const terminalEvents = list.filter(isTerminal)
          expect(terminalEvents.length).toBeLessThanOrEqual(1)
          if (terminalEvents.length === 1) {
            terminals += 1
            expect(list[list.length - 1]).toBe(terminalEvents[0])
          }
          if (list.some((event) => event.kind === 'db-rejected')) {
            expect(list.some((event) => event.kind === 'api-service-end')).toBe(true)
          }
          if (list.some((event) => event.kind === 'api-rejected')) {
            expect(list.some((event) => event.kind === 'db-arrival')).toBe(false)
          }
        }
        expect(terminals).toBe(metrics.completed + metrics.rejected)
        const apiRejectionsFromLog = events.filter(
          (entry) => entry.event.kind === 'api-rejected',
        ).length
        const dbRejectionsFromLog = events.filter(
          (entry) => entry.event.kind === 'db-rejected',
        ).length
        expect(apiRejectionsFromLog).toBe(metrics.rejectedByNode.api)
        expect(dbRejectionsFromLog).toBe(metrics.rejectedByNode.db)
      }),
      options,
    )
  })

  it('processes service ends before arrivals at the same instant', () => {
    fc.assert(
      fc.property(configArb, (config) => {
        const { events } = runScenario(config)
        const byTime = new Map<number, SimulationEvent[]>()
        for (const entry of events) {
          const list = byTime.get(entry.time) ?? []
          list.push(entry.event)
          byTime.set(entry.time, list)
        }
        for (const list of byTime.values()) {
          const lastServiceEnd = list.findLastIndex(
            (event) => event.kind === 'api-service-end' || event.kind === 'db-service-end',
          )
          const firstArrival = list.findIndex(isArrival)
          if (lastServiceEnd !== -1 && firstArrival !== -1) {
            expect(lastServiceEnd).toBeLessThan(firstArrival)
          }
        }
      }),
      options,
    )
  })

  it('is deterministic for the same configuration', () => {
    fc.assert(
      fc.property(configArb, (config) => {
        const first = runScenario(config)
        const second = runScenario(config)
        expect(second.metrics).toEqual(first.metrics)
        expect(second.events).toEqual(first.events)
      }),
      options,
    )
  })

  it('never simulates beyond the horizon and reports the effective window', () => {
    fc.assert(
      fc.property(configArb, (config) => {
        const result = runScenario(config)
        expect(result.simulatedMs).toBeGreaterThanOrEqual(0)
        expect(result.simulatedMs).toBeLessThanOrEqual(config.horizonMs)
        if (result.status.state === 'completed') {
          expect(result.simulatedMs).toBe(config.horizonMs)
        }
      }),
      options,
    )
  })
})
