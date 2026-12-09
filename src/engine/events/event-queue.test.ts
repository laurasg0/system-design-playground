import { describe, expect, it } from 'vitest'
import { EVENT_PRIORITY, EventQueue } from './event-queue'

describe('EventQueue', () => {
  it('pops events in simulated time order regardless of scheduling order', () => {
    const queue = new EventQueue<string>()
    queue.schedule('late', 20, EVENT_PRIORITY.arrival)
    queue.schedule('early', 10, EVENT_PRIORITY.arrival)
    queue.schedule('middle', 15, EVENT_PRIORITY.arrival)
    const popped = [queue.pop()?.event, queue.pop()?.event, queue.pop()?.event]
    expect(popped).toEqual(['early', 'middle', 'late'])
  })

  it('processes service ends before arrivals at the same instant', () => {
    const queue = new EventQueue<string>()
    queue.schedule('arrival', 5, EVENT_PRIORITY.arrival)
    queue.schedule('service-end', 5, EVENT_PRIORITY.serviceEnd)
    expect(queue.pop()?.event).toBe('service-end')
    expect(queue.pop()?.event).toBe('arrival')
  })

  it('keeps scheduling order for exact ties', () => {
    const queue = new EventQueue<string>()
    queue.schedule('first', 5, EVENT_PRIORITY.arrival)
    queue.schedule('second', 5, EVENT_PRIORITY.arrival)
    expect(queue.pop()?.event).toBe('first')
    expect(queue.pop()?.event).toBe('second')
  })

  it('reports size and returns undefined when empty', () => {
    const queue = new EventQueue<string>()
    expect(queue.size).toBe(0)
    expect(queue.pop()).toBeUndefined()
    queue.schedule('only', 1, EVENT_PRIORITY.arrival)
    expect(queue.size).toBe(1)
    expect(queue.peek()?.event).toBe('only')
  })

  it('rejects invalid times', () => {
    const queue = new EventQueue<string>()
    expect(() => queue.schedule('bad', -1, 0)).toThrow(RangeError)
    expect(() => queue.schedule('bad', Number.NaN, 0)).toThrow(RangeError)
  })
})
