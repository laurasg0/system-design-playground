import { describe, expect, it } from 'vitest'
import { percentileNearestRank } from './percentile'

describe('percentileNearestRank', () => {
  it('returns undefined without samples instead of zero', () => {
    expect(percentileNearestRank([], 50)).toBeUndefined()
  })

  it('returns the only sample', () => {
    expect(percentileNearestRank([42], 99)).toBe(42)
  })

  it('uses nearest-rank on sorted data without mutating the input', () => {
    const samples = [10, 1, 9, 2, 8, 3, 7, 4, 6, 5]
    expect(percentileNearestRank(samples, 50)).toBe(5)
    expect(percentileNearestRank(samples, 95)).toBe(10)
    expect(samples).toEqual([10, 1, 9, 2, 8, 3, 7, 4, 6, 5])
  })

  it('rejects p outside (0, 100]', () => {
    expect(() => percentileNearestRank([1], 0)).toThrow(RangeError)
    expect(() => percentileNearestRank([1], 101)).toThrow(RangeError)
  })
})
