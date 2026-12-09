export interface ScheduledEvent<T> {
  readonly time: number
  readonly priority: number
  readonly sequence: number
  readonly event: T
}

export const EVENT_PRIORITY = {
  serviceEnd: 0,
  arrival: 1,
} as const

export class EventQueue<T> {
  private readonly heap: ScheduledEvent<T>[] = []
  private nextSequence = 0

  get size(): number {
    return this.heap.length
  }

  schedule(event: T, time: number, priority: number): void {
    if (!Number.isFinite(time) || time < 0) {
      throw new RangeError('time must be a finite non-negative number')
    }
    if (!Number.isFinite(priority)) {
      throw new RangeError('priority must be finite')
    }
    const scheduled: ScheduledEvent<T> = { time, priority, sequence: this.nextSequence, event }
    this.nextSequence += 1
    this.heap.push(scheduled)
    this.siftUp(this.heap.length - 1)
  }

  peek(): ScheduledEvent<T> | undefined {
    return this.heap[0]
  }

  pop(): ScheduledEvent<T> | undefined {
    const top = this.heap[0]
    if (top === undefined) {
      return undefined
    }
    const last = this.heap.pop()
    if (last !== undefined && this.heap.length > 0) {
      this.heap[0] = last
      this.siftDown(0)
    }
    return top
  }

  private siftUp(index: number): void {
    let current = index
    while (current > 0) {
      const parent = (current - 1) >> 1
      if (compare(this.heap[parent], this.heap[current]) <= 0) {
        return
      }
      this.swap(parent, current)
      current = parent
    }
  }

  private siftDown(index: number): void {
    let current = index
    for (;;) {
      const left = current * 2 + 1
      const right = left + 1
      let smallest = current
      if (left < this.heap.length && compare(this.heap[left], this.heap[smallest]) < 0) {
        smallest = left
      }
      if (right < this.heap.length && compare(this.heap[right], this.heap[smallest]) < 0) {
        smallest = right
      }
      if (smallest === current) {
        return
      }
      this.swap(current, smallest)
      current = smallest
    }
  }

  private swap(a: number, b: number): void {
    const temporary = this.heap[a]
    this.heap[a] = this.heap[b]
    this.heap[b] = temporary
  }
}

function compare<T>(a: ScheduledEvent<T>, b: ScheduledEvent<T>): number {
  return a.time - b.time || a.priority - b.priority || a.sequence - b.sequence
}
