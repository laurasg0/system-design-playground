export interface ResourceNodeConfig {
  readonly servers: number
  readonly serviceMeanMs: number
  readonly capacity: number
}

export type Admission<T> =
  | { readonly outcome: 'served'; readonly request: T; readonly serverIndex: number }
  | { readonly outcome: 'queued' }
  | { readonly outcome: 'rejected'; readonly reason: 'capacity' }

export interface ServedRequest<T> {
  readonly request: T
  readonly serverIndex: number
}

export interface ResourceNodeMetrics {
  readonly arrivals: number
  readonly admitted: number
  readonly rejected: number
  readonly completed: number
  readonly queueLength: number
  readonly maxQueue: number
  readonly inService: number
  readonly meanQueue: number | undefined
  readonly utilization: number | undefined
  readonly throughputPerSecond: number | undefined
  readonly offeredLoadErlangs: number | undefined
  readonly offeredUtilization: number | undefined
  readonly meanWaitMs: number | undefined
  readonly meanServiceMs: number | undefined
}

interface WaitingRequest<T> {
  readonly request: T
  readonly arrivedAt: number
}

interface ActiveService<T> {
  readonly request: T
  readonly startedAt: number
}

export class ResourceNode<T> {
  readonly servers: number
  readonly serviceMeanMs: number
  readonly capacity: number

  private readonly waiting: WaitingRequest<T>[] = []
  private readonly active: (ActiveService<T> | undefined)[]
  private lastChange = 0
  private busyArea = 0
  private queueArea = 0
  private maxQueueLength = 0
  private arrivalsCount = 0
  private admittedCount = 0
  private rejectedCount = 0
  private completedCount = 0
  private totalWait = 0
  private waitSamples = 0
  private totalService = 0
  private serviceSamples = 0

  constructor(config: ResourceNodeConfig) {
    if (!Number.isInteger(config.servers) || config.servers < 1) {
      throw new RangeError('servers must be an integer greater than or equal to 1')
    }
    if (!Number.isFinite(config.serviceMeanMs) || !(config.serviceMeanMs > 0)) {
      throw new RangeError('serviceMeanMs must be positive and finite')
    }
    if (!Number.isInteger(config.capacity) || config.capacity < config.servers) {
      throw new RangeError('capacity must be an integer greater than or equal to servers')
    }
    this.servers = config.servers
    this.serviceMeanMs = config.serviceMeanMs
    this.capacity = config.capacity
    this.active = Array.from({ length: config.servers })
  }

  get queueLength(): number {
    return this.waiting.length
  }

  get inService(): number {
    return this.active.filter((service) => service !== undefined).length
  }

  get capacityPerSecond(): number {
    return (1000 * this.servers) / this.serviceMeanMs
  }

  tryAdmit(request: T, time: number): Admission<T> {
    this.accrueUntil(time)
    this.arrivalsCount += 1
    if (this.inService < this.servers) {
      this.admittedCount += 1
      this.waitSamples += 1
      return { outcome: 'served', ...this.startService(request, time) }
    }
    if (this.inService + this.waiting.length < this.capacity) {
      this.admittedCount += 1
      this.waiting.push({ request, arrivedAt: time })
      this.maxQueueLength = Math.max(this.maxQueueLength, this.waiting.length)
      return { outcome: 'queued' }
    }
    this.rejectedCount += 1
    return { outcome: 'rejected', reason: 'capacity' }
  }

  completeService(serverIndex: number, time: number): ServedRequest<T> | undefined {
    const service = this.active[serverIndex]
    if (service === undefined) {
      throw new Error(`server ${serverIndex} is not busy`)
    }
    this.accrueUntil(time)
    this.totalService += time - service.startedAt
    this.serviceSamples += 1
    this.completedCount += 1
    this.active[serverIndex] = undefined
    const next = this.waiting[0]
    if (next === undefined) {
      return undefined
    }
    this.waiting.shift()
    this.totalWait += time - next.arrivedAt
    this.waitSamples += 1
    return this.startService(next.request, time)
  }

  finalize(time: number): ResourceNodeMetrics {
    if (!Number.isFinite(time) || time < 0 || time < this.lastChange) {
      throw new RangeError(
        'finalize time must be finite, non-negative and not before the last event',
      )
    }
    const hasWindow = time > 0
    const elapsed = hasWindow ? time - this.lastChange : 0
    const busyArea = this.busyArea + this.inService * elapsed
    const queueArea = this.queueArea + this.waiting.length * elapsed
    const arrivalRate = hasWindow ? (this.arrivalsCount * 1000) / time : undefined
    const offeredLoad =
      arrivalRate === undefined ? undefined : (arrivalRate * this.serviceMeanMs) / 1000
    return {
      arrivals: this.arrivalsCount,
      admitted: this.admittedCount,
      rejected: this.rejectedCount,
      completed: this.completedCount,
      queueLength: this.waiting.length,
      maxQueue: this.maxQueueLength,
      inService: this.inService,
      meanQueue: hasWindow ? queueArea / time : undefined,
      utilization: hasWindow ? busyArea / (this.servers * time) : undefined,
      throughputPerSecond: hasWindow ? (this.completedCount * 1000) / time : undefined,
      offeredLoadErlangs: offeredLoad,
      offeredUtilization: offeredLoad === undefined ? undefined : offeredLoad / this.servers,
      meanWaitMs: this.waitSamples > 0 ? this.totalWait / this.waitSamples : undefined,
      meanServiceMs: this.serviceSamples > 0 ? this.totalService / this.serviceSamples : undefined,
    }
  }

  private accrueUntil(time: number): void {
    const elapsed = time - this.lastChange
    if (!Number.isFinite(time) || elapsed < 0) {
      throw new RangeError('time must be finite and cannot move backwards')
    }
    this.busyArea += this.inService * elapsed
    this.queueArea += this.waiting.length * elapsed
    this.lastChange = time
  }

  private startService(request: T, time: number): ServedRequest<T> {
    const serverIndex = this.freeServerIndex()
    if (serverIndex === undefined) {
      throw new Error('cannot start service without a free server')
    }
    this.active[serverIndex] = { request, startedAt: time }
    return { request, serverIndex }
  }

  private freeServerIndex(): number | undefined {
    const index = this.active.indexOf(undefined)
    return index === -1 ? undefined : index
  }
}
