import { describe, expect, it } from 'vitest'
import { nodeState } from './node-state'

describe('nodeState', () => {
  it('is normal when idle', () => {
    expect(nodeState({ inService: 0, queueLength: 0, capacity: 5, utilization: 0.1 })).toBe(
      'normal',
    )
  })

  it('is saturated when requests wait or utilization is high', () => {
    expect(nodeState({ inService: 1, queueLength: 1, capacity: 5, utilization: 0.2 })).toBe(
      'saturated',
    )
    expect(nodeState({ inService: 1, queueLength: 0, capacity: 5, utilization: 0.85 })).toBe(
      'saturated',
    )
  })

  it('is full at capacity', () => {
    expect(nodeState({ inService: 1, queueLength: 1, capacity: 2, utilization: 0.9 })).toBe('full')
  })

  it('treats an unavailable utilization as zero', () => {
    expect(nodeState({ inService: 0, queueLength: 0, capacity: 1, utilization: undefined })).toBe(
      'normal',
    )
  })
})
