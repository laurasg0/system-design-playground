import { describe, expect, it } from 'vitest'
import { EVENT_PRIORITY, EventQueue } from '../events/event-queue'
import { sampleExponential } from '../random/exponential'
import { createStream } from '../random/random'
import { ResourceNode, type ResourceNodeMetrics } from './resource-node'

function node(servers: number, serviceMeanMs: number, capacity: number) {
  return new ResourceNode<string>({ servers, serviceMeanMs, capacity })
}

type NodeEvent =
  { readonly kind: 'arrival' } | { readonly kind: 'service-end'; readonly serverIndex: number }

interface IsolatedNodeOptions {
  readonly servers: number
  readonly serviceMeanMs: number
  readonly capacity: number
  readonly arrivalRatePerSecond: number
  readonly horizonMs: number
  readonly seed: number
}

function runIsolatedNode(options: IsolatedNodeOptions): ResourceNodeMetrics {
  const resource = new ResourceNode<number>({
    servers: options.servers,
    serviceMeanMs: options.serviceMeanMs,
    capacity: options.capacity,
  })
  const arrivals = createStream(options.seed, 'arrival')
  const service = createStream(options.seed, 'service')
  const agenda = new EventQueue<NodeEvent>()
  const interarrivalMean = 1000 / options.arrivalRatePerSecond
  let nextRequest = 0

  const scheduleArrival = (time: number) => {
    agenda.schedule({ kind: 'arrival' }, time, EVENT_PRIORITY.arrival)
  }
  const scheduleServiceEnd = (serverIndex: number, time: number) => {
    agenda.schedule(
      { kind: 'service-end', serverIndex },
      time + sampleExponential(service, options.serviceMeanMs),
      EVENT_PRIORITY.serviceEnd,
    )
  }

  scheduleArrival(sampleExponential(arrivals, interarrivalMean))

  for (let scheduled = agenda.pop(); scheduled; scheduled = agenda.pop()) {
    if (scheduled.time > options.horizonMs) {
      break
    }
    const time = scheduled.time
    const event = scheduled.event
    if (event.kind === 'arrival') {
      const admission = resource.tryAdmit(nextRequest, time)
      nextRequest += 1
      if (admission.outcome === 'served') {
        scheduleServiceEnd(admission.serverIndex, time)
      }
      scheduleArrival(time + sampleExponential(arrivals, interarrivalMean))
    } else {
      const next = resource.completeService(event.serverIndex, time)
      if (next !== undefined) {
        scheduleServiceEnd(next.serverIndex, time)
      }
    }
  }

  return resource.finalize(options.horizonMs)
}

describe('ResourceNode with Poisson arrivals', () => {
  it('keeps the counters consistent', () => {
    const metrics = runIsolatedNode({
      servers: 2,
      serviceMeanMs: 100,
      capacity: 6,
      arrivalRatePerSecond: 20,
      horizonMs: 60_000,
      seed: 42,
    })
    expect(metrics.admitted + metrics.rejected).toBe(metrics.arrivals)
    expect(metrics.completed + metrics.inService + metrics.queueLength).toBe(metrics.admitted)
    expect(metrics.utilization).toBeGreaterThanOrEqual(0)
    expect(metrics.utilization).toBeLessThanOrEqual(1)
    expect(metrics.meanQueue).toBeGreaterThanOrEqual(0)
  })

  it('rejects requests when the node is overloaded', () => {
    const metrics = runIsolatedNode({
      servers: 1,
      serviceMeanMs: 100,
      capacity: 1,
      arrivalRatePerSecond: 50,
      horizonMs: 60_000,
      seed: 42,
    })
    expect(metrics.rejected).toBeGreaterThan(0)
    expect(metrics.maxQueue).toBe(0)
  })

  it('keeps utilization low when there is spare capacity', () => {
    const metrics = runIsolatedNode({
      servers: 4,
      serviceMeanMs: 100,
      capacity: 20,
      arrivalRatePerSecond: 2,
      horizonMs: 60_000,
      seed: 7,
    })
    expect(metrics.utilization).toBeLessThan(0.2)
    expect(metrics.rejected).toBe(0)
  })

  it('is reproducible with the same seed', () => {
    const options: IsolatedNodeOptions = {
      servers: 2,
      serviceMeanMs: 100,
      capacity: 6,
      arrivalRatePerSecond: 20,
      horizonMs: 60_000,
      seed: 42,
    }
    expect(runIsolatedNode(options)).toEqual(runIsolatedNode(options))
  })
})

describe('ResourceNode admission', () => {
  it('serves immediately while a server is free', () => {
    const resource = node(1, 100, 3)
    expect(resource.tryAdmit('a', 0)).toEqual({ outcome: 'served', request: 'a', serverIndex: 0 })
    expect(resource.inService).toBe(1)
  })

  it('queues in FIFO order when all servers are busy and serves the oldest first', () => {
    const resource = node(1, 100, 3)
    resource.tryAdmit('a', 0)
    expect(resource.tryAdmit('b', 10)).toEqual({ outcome: 'queued' })
    expect(resource.tryAdmit('c', 20)).toEqual({ outcome: 'queued' })
    expect(resource.queueLength).toBe(2)
    expect(resource.completeService(0, 50)).toEqual({ request: 'b', serverIndex: 0 })
    expect(resource.queueLength).toBe(1)
  })

  it('rejects the incoming request when the node is full', () => {
    const resource = node(1, 100, 2)
    resource.tryAdmit('a', 0)
    resource.tryAdmit('b', 1)
    expect(resource.tryAdmit('c', 2)).toEqual({ outcome: 'rejected', reason: 'capacity' })
    expect(resource.queueLength).toBe(1)
  })

  it('supports a zero-size queue when capacity equals servers', () => {
    const resource = node(1, 100, 1)
    resource.tryAdmit('a', 0)
    expect(resource.tryAdmit('b', 1)).toEqual({ outcome: 'rejected', reason: 'capacity' })
  })

  it('rejects invalid configuration', () => {
    expect(() => node(0, 100, 1)).toThrow(RangeError)
    expect(() => node(1, 0, 1)).toThrow(RangeError)
    expect(() => node(1, 100, 0)).toThrow(RangeError)
  })
})

describe('ResourceNode metrics', () => {
  it('accumulates time-weighted metrics exactly', () => {
    const resource = node(1, 100, 3)
    resource.tryAdmit('a', 0)
    resource.tryAdmit('b', 50)
    resource.completeService(0, 100)
    resource.completeService(0, 200)

    const metrics = resource.finalize(200)

    expect(metrics.arrivals).toBe(2)
    expect(metrics.admitted).toBe(2)
    expect(metrics.rejected).toBe(0)
    expect(metrics.completed).toBe(2)
    expect(metrics.maxQueue).toBe(1)
    expect(metrics.meanQueue).toBeCloseTo(0.25)
    expect(metrics.utilization).toBeCloseTo(1)
    expect(metrics.meanWaitMs).toBeCloseTo(25)
    expect(metrics.meanServiceMs).toBeCloseTo(100)
    expect(metrics.throughputPerSecond).toBeCloseTo(10)
    expect(metrics.offeredLoadErlangs).toBeCloseTo(1)
    expect(metrics.offeredUtilization).toBeCloseTo(1)
  })

  it('reports time-based metrics as unavailable without a window', () => {
    const metrics = node(1, 100, 1).finalize(0)
    expect(metrics.meanQueue).toBeUndefined()
    expect(metrics.utilization).toBeUndefined()
    expect(metrics.throughputPerSecond).toBeUndefined()
    expect(metrics.offeredLoadErlangs).toBeUndefined()
    expect(metrics.offeredUtilization).toBeUndefined()
  })

  it('rejects a negative finalize time', () => {
    expect(() => node(1, 100, 1).finalize(-1)).toThrow(RangeError)
  })

  it('derives theoretical capacity from concurrency and service time', () => {
    expect(node(4, 250, 10).capacityPerSecond).toBeCloseTo(16)
  })

  it('counts rejections and keeps utilization within [0, 1]', () => {
    const resource = node(1, 100, 1)
    resource.tryAdmit('a', 0)
    resource.tryAdmit('b', 10)

    const metrics = resource.finalize(100)

    expect(metrics.rejected).toBe(1)
    expect(metrics.utilization).toBeGreaterThanOrEqual(0)
    expect(metrics.utilization).toBeLessThanOrEqual(1)
  })

  it('reports unavailable means without samples instead of zero', () => {
    const metrics = node(1, 100, 1).finalize(100)
    expect(metrics.meanWaitMs).toBeUndefined()
    expect(metrics.meanServiceMs).toBeUndefined()
  })
})
