export interface LoggedEvent<T> {
  readonly sequence: number
  readonly time: number
  readonly event: T
}

export class EventLog<T> {
  private readonly items: LoggedEvent<T>[] = []
  private lastTime = 0

  get size(): number {
    return this.items.length
  }

  get entries(): readonly LoggedEvent<T>[] {
    return this.items
  }

  append(time: number, event: T): void {
    if (!Number.isFinite(time) || time < this.lastTime) {
      throw new RangeError('event time must be finite and cannot move backwards')
    }
    const entry: LoggedEvent<T> = { sequence: this.items.length, time, event }
    this.items.push(entry)
    this.lastTime = time
  }
}
