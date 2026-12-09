import { describe, expect, it } from 'vitest'
import { createStream } from './random'

function take(random: () => number, count: number): number[] {
  return Array.from({ length: count }, () => random())
}

describe('createStream', () => {
  it('reproduces the same sequence for the same seed and source', () => {
    expect(take(createStream(42, 'arrival'), 10)).toEqual(take(createStream(42, 'arrival'), 10))
  })

  it('gives independent sequences per source and per seed', () => {
    expect(take(createStream(42, 'arrival'), 5)).not.toEqual(
      take(createStream(42, 'api-service'), 5),
    )
    expect(take(createStream(42, 'arrival'), 5)).not.toEqual(take(createStream(43, 'arrival'), 5))
  })

  it('returns values in [0, 1)', () => {
    const random = createStream(7, 'db-service')
    for (const value of take(random, 1000)) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })
})
