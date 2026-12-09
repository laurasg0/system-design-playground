import { describe, expect, it } from 'vitest'
import { EventLog } from './event-log'

describe('EventLog', () => {
  it('assigns a monotonic sequence and keeps order', () => {
    const log = new EventLog<string>()
    log.append(0, 'first')
    log.append(5, 'second')
    log.append(5, 'third')
    expect(log.entries.map((entry) => entry.event)).toEqual(['first', 'second', 'third'])
    expect(log.entries.map((entry) => entry.sequence)).toEqual([0, 1, 2])
  })

  it('rejects time moving backwards', () => {
    const log = new EventLog<string>()
    log.append(5, 'first')
    expect(() => log.append(4, 'backwards')).toThrow(RangeError)
    expect(log.size).toBe(1)
  })
})
