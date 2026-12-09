import { describe, expect, it } from 'vitest'
import { sampleExponential } from './exponential'

const constant = (value: number) => () => value

describe('sampleExponential', () => {
  it('returns the mean times ln(2) for u = 0.5', () => {
    expect(sampleExponential(constant(0.5), 1000)).toBeCloseTo(1000 * Math.LN2, 6)
  })

  it('never returns zero, even for u = 0', () => {
    expect(sampleExponential(constant(0), 1000)).toBeGreaterThan(0)
  })

  it('stays finite and positive for u close to 1', () => {
    const value = sampleExponential(constant(1 - Number.EPSILON), 1000)
    expect(Number.isFinite(value)).toBe(true)
    expect(value).toBeGreaterThan(0)
  })

  it('rejects a non-positive mean', () => {
    expect(() => sampleExponential(constant(0.5), 0)).toThrow(RangeError)
    expect(() => sampleExponential(constant(0.5), -1)).toThrow(RangeError)
  })

  it('rejects a random value outside [0, 1)', () => {
    expect(() => sampleExponential(constant(1), 1000)).toThrow(RangeError)
    expect(() => sampleExponential(constant(-0.1), 1000)).toThrow(RangeError)
  })
})
