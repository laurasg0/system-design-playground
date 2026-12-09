import { describe, expect, it } from 'vitest'
import { SimClock } from './clock'

describe('SimClock', () => {
  it('starts at zero and only moves forward', () => {
    const clock = new SimClock()
    expect(clock.now).toBe(0)
    clock.advanceTo(10)
    expect(clock.now).toBe(10)
    clock.advanceTo(10)
    expect(clock.now).toBe(10)
    expect(() => clock.advanceTo(9)).toThrow(RangeError)
    expect(clock.now).toBe(10)
  })

  it('rejects invalid times', () => {
    const clock = new SimClock()
    expect(() => clock.advanceTo(-1)).toThrow(RangeError)
    expect(() => clock.advanceTo(Number.NaN)).toThrow(RangeError)
  })
})
