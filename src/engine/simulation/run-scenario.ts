import { EventLog, type LoggedEvent } from '../events/event-log'
import { EVENT_PRIORITY, EventQueue } from '../events/event-queue'
import { percentileNearestRank } from '../metrics/percentile'
import {
  ResourceNode,
  type ResourceNodeConfig,
  type ResourceNodeMetrics,
} from '../node/resource-node'
import { sampleExponential } from '../random/exponential'
import { createStream } from '../random/random'
import { SimClock } from '../time/clock'

export interface ScenarioConfig {
  readonly arrivalRatePerSecond: number
  readonly horizonMs: number
  readonly seed: number
  readonly api: ResourceNodeConfig
  readonly db: ResourceNodeConfig
}

export type SimulationEvent =
  | { readonly kind: 'request-generated'; readonly requestId: number }
  | { readonly kind: 'api-service-start'; readonly requestId: number; readonly serverIndex: number }
  | { readonly kind: 'api-service-end'; readonly requestId: number; readonly serverIndex: number }
  | { readonly kind: 'api-rejected'; readonly requestId: number; readonly reason: 'capacity' }
  | { readonly kind: 'db-arrival'; readonly requestId: number }
  | { readonly kind: 'db-service-start'; readonly requestId: number; readonly serverIndex: number }
  | { readonly kind: 'db-service-end'; readonly requestId: number; readonly serverIndex: number }
  | { readonly kind: 'db-rejected'; readonly requestId: number; readonly reason: 'capacity' }
  | { readonly kind: 'request-completed'; readonly requestId: number }

export interface LatencyMetrics {
  readonly samples: number
  readonly meanMs: number | undefined
  readonly p50Ms: number | undefined
  readonly p95Ms: number | undefined
  readonly p99Ms: number | undefined
}

export interface RunMetrics {
  readonly generated: number
  readonly completed: number
  readonly rejected: number
  readonly pending: number
  readonly rejectedByNode: { readonly api: number; readonly db: number }
  readonly rejectionRate: number | undefined
  readonly throughputPerSecond: number
  readonly latency: LatencyMetrics
  readonly endToEndWaitMs: number | undefined
  readonly systemCapacityPerSecond: number
  readonly api: ResourceNodeMetrics
  readonly db: ResourceNodeMetrics
}

export interface RunResult {
  readonly status: 'completed'
  readonly config: ScenarioConfig
  readonly simulatedMs: number
  readonly metrics: RunMetrics
  readonly events: readonly LoggedEvent<SimulationEvent>[]
}

type AgendaEvent =
  | { readonly kind: 'arrival'; readonly requestId: number }
  | { readonly kind: 'api-end'; readonly requestId: number; readonly serverIndex: number }
  | { readonly kind: 'db-arrival'; readonly requestId: number }
  | { readonly kind: 'db-end'; readonly requestId: number; readonly serverIndex: number }

interface NodeKinds {
  readonly start: 'api-service-start' | 'db-service-start'
  readonly rejected: 'api-rejected' | 'db-rejected'
}

interface NodeDriver {
  readonly node: ResourceNode<number>
  readonly startedAt: number[]
  readonly kinds: NodeKinds
  readonly scheduleEnd: (requestId: number, serverIndex: number, time: number) => void
}

export function runScenario(config: ScenarioConfig): RunResult {
  if (!Number.isFinite(config.arrivalRatePerSecond) || !(config.arrivalRatePerSecond > 0)) {
    throw new RangeError('arrivalRatePerSecond must be positive and finite')
  }
  if (!Number.isFinite(config.horizonMs) || !(config.horizonMs > 0)) {
    throw new RangeError('horizonMs must be positive and finite')
  }

  const api = new ResourceNode<number>(config.api)
  const db = new ResourceNode<number>(config.db)
  const agenda = new EventQueue<AgendaEvent>()
  const clock = new SimClock()
  const log = new EventLog<SimulationEvent>()
  const arrivals = createStream(config.seed, 'arrival')
  const apiService = createStream(config.seed, 'api-service')
  const dbService = createStream(config.seed, 'db-service')

  const interarrivalMean = 1000 / config.arrivalRatePerSecond
  const generatedAt: number[] = []
  const apiStartedAt: number[] = []
  const dbArrivedAt: number[] = []
  const dbStartedAt: number[] = []
  const latencies: number[] = []
  let totalEndToEndWait = 0
  let nextRequestId = 0
  let generated = 0
  let completed = 0

  const scheduleArrival = (time: number) => {
    agenda.schedule({ kind: 'arrival', requestId: nextRequestId }, time, EVENT_PRIORITY.arrival)
    nextRequestId += 1
  }

  const scheduleApiEnd = (requestId: number, serverIndex: number, time: number) => {
    agenda.schedule(
      { kind: 'api-end', requestId, serverIndex },
      time + sampleExponential(apiService, config.api.serviceMeanMs),
      EVENT_PRIORITY.serviceEnd,
    )
  }

  const scheduleDbEnd = (requestId: number, serverIndex: number, time: number) => {
    agenda.schedule(
      { kind: 'db-end', requestId, serverIndex },
      time + sampleExponential(dbService, config.db.serviceMeanMs),
      EVENT_PRIORITY.serviceEnd,
    )
  }

  const apiDriver: NodeDriver = {
    node: api,
    startedAt: apiStartedAt,
    kinds: { start: 'api-service-start', rejected: 'api-rejected' },
    scheduleEnd: scheduleApiEnd,
  }

  const dbDriver: NodeDriver = {
    node: db,
    startedAt: dbStartedAt,
    kinds: { start: 'db-service-start', rejected: 'db-rejected' },
    scheduleEnd: scheduleDbEnd,
  }

  const admitAt = (driver: NodeDriver, requestId: number, time: number): void => {
    const admission = driver.node.tryAdmit(requestId, time)
    if (admission.outcome === 'served') {
      driver.startedAt[requestId] = time
      log.append(time, {
        kind: driver.kinds.start,
        requestId,
        serverIndex: admission.serverIndex,
      })
      driver.scheduleEnd(requestId, admission.serverIndex, time)
    } else if (admission.outcome === 'rejected') {
      log.append(time, { kind: driver.kinds.rejected, requestId, reason: admission.reason })
    }
  }

  const completeAt = (driver: NodeDriver, serverIndex: number, time: number): void => {
    const promoted = driver.node.completeService(serverIndex, time)
    if (promoted !== undefined) {
      driver.startedAt[promoted.request] = time
      log.append(time, {
        kind: driver.kinds.start,
        requestId: promoted.request,
        serverIndex: promoted.serverIndex,
      })
      driver.scheduleEnd(promoted.request, promoted.serverIndex, time)
    }
  }

  scheduleArrival(sampleExponential(arrivals, interarrivalMean))

  for (let scheduled = agenda.pop(); scheduled; scheduled = agenda.pop()) {
    if (scheduled.time > config.horizonMs) {
      break
    }
    const time = scheduled.time
    clock.advanceTo(time)
    const event = scheduled.event

    if (event.kind === 'arrival') {
      const requestId = event.requestId
      generated += 1
      generatedAt[requestId] = time
      log.append(time, { kind: 'request-generated', requestId })
      admitAt(apiDriver, requestId, time)
      scheduleArrival(time + sampleExponential(arrivals, interarrivalMean))
    } else if (event.kind === 'api-end') {
      log.append(time, {
        kind: 'api-service-end',
        requestId: event.requestId,
        serverIndex: event.serverIndex,
      })
      completeAt(apiDriver, event.serverIndex, time)
      agenda.schedule(
        { kind: 'db-arrival', requestId: event.requestId },
        time,
        EVENT_PRIORITY.arrival,
      )
    } else if (event.kind === 'db-arrival') {
      const requestId = event.requestId
      dbArrivedAt[requestId] = time
      log.append(time, { kind: 'db-arrival', requestId })
      admitAt(dbDriver, requestId, time)
    } else {
      log.append(time, {
        kind: 'db-service-end',
        requestId: event.requestId,
        serverIndex: event.serverIndex,
      })
      completeAt(dbDriver, event.serverIndex, time)
      log.append(time, { kind: 'request-completed', requestId: event.requestId })
      completed += 1
      const requestId = event.requestId
      latencies.push(time - generatedAt[requestId])
      totalEndToEndWait +=
        apiStartedAt[requestId] -
        generatedAt[requestId] +
        (dbStartedAt[requestId] - dbArrivedAt[requestId])
    }
  }

  const horizon = config.horizonMs
  const apiMetrics = api.finalize(horizon)
  const dbMetrics = db.finalize(horizon)
  const rejected = apiMetrics.rejected + dbMetrics.rejected

  return {
    status: 'completed',
    config,
    simulatedMs: horizon,
    metrics: {
      generated,
      completed,
      rejected,
      pending: generated - completed - rejected,
      rejectedByNode: { api: apiMetrics.rejected, db: dbMetrics.rejected },
      rejectionRate: generated > 0 ? rejected / generated : undefined,
      throughputPerSecond: (completed * 1000) / horizon,
      latency: {
        samples: latencies.length,
        meanMs: mean(latencies),
        p50Ms: percentileNearestRank(latencies, 50),
        p95Ms: percentileNearestRank(latencies, 95),
        p99Ms: percentileNearestRank(latencies, 99),
      },
      endToEndWaitMs: completed > 0 ? totalEndToEndWait / completed : undefined,
      systemCapacityPerSecond: Math.min(api.capacityPerSecond, db.capacityPerSecond),
      api: apiMetrics,
      db: dbMetrics,
    },
    events: log.entries,
  }
}

function mean(values: readonly number[]): number | undefined {
  if (values.length === 0) {
    return undefined
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length
}
