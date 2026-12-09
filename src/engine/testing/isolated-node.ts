import { EVENT_PRIORITY, EventQueue } from '../events/event-queue'
import { ResourceNode, type ResourceNodeMetrics } from '../node/resource-node'
import { sampleExponential } from '../random/exponential'
import { createStream } from '../random/random'

type NodeEvent =
  { readonly kind: 'arrival' } | { readonly kind: 'service-end'; readonly serverIndex: number }

export interface IsolatedNodeOptions {
  readonly servers: number
  readonly serviceMeanMs: number
  readonly capacity: number
  readonly arrivalRatePerSecond: number
  readonly horizonMs: number
  readonly seed: number
}

export function runIsolatedNode(options: IsolatedNodeOptions): ResourceNodeMetrics {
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
