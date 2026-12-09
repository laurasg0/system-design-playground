import { expect } from 'vitest'
import type { ConfidenceInterval } from './statistics'

export function expectInside(interval: ConfidenceInterval, value: number): void {
  expect(value).toBeGreaterThanOrEqual(interval.mean - interval.halfWidth)
  expect(value).toBeLessThanOrEqual(interval.mean + interval.halfWidth)
}
