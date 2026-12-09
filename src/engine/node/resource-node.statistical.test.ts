import { describe, it } from 'vitest'
import { expectInside } from '../testing/expect-inside'
import { runIsolatedNode, type IsolatedNodeOptions } from '../testing/isolated-node'
import { erlangB, mmckReference, type MmckReference } from '../testing/mmck'
import { meanConfidenceInterval, required } from '../testing/statistics'
import type { ResourceNodeMetrics } from './resource-node'

const RUNS = 10
const HORIZON_MS = 600_000

type NodeOptions = Omit<IsolatedNodeOptions, 'horizonMs' | 'seed'>

function runMany(options: NodeOptions): ResourceNodeMetrics[] {
  return Array.from({ length: RUNS }, (_, index) =>
    runIsolatedNode({ ...options, horizonMs: HORIZON_MS, seed: 100 + index }),
  )
}

function expectMatchesReference(
  runs: readonly ResourceNodeMetrics[],
  reference: MmckReference,
): void {
  expectInside(
    meanConfidenceInterval(runs.map((run) => run.rejected / run.arrivals)),
    reference.rejectionProbability,
  )
  expectInside(
    meanConfidenceInterval(runs.map((run) => required(run.meanQueue))),
    reference.meanQueue,
  )
  expectInside(
    meanConfidenceInterval(runs.map((run) => required(run.utilization))),
    reference.utilization,
  )
}

describe('ResourceNode against M/M/c/K reference', () => {
  it('matches blocking, queue length and utilization for a single server', () => {
    const runs = runMany({ servers: 1, serviceMeanMs: 100, capacity: 10, arrivalRatePerSecond: 8 })
    expectMatchesReference(
      runs,
      mmckReference({ servers: 1, capacity: 10, arrivalRatePerSecond: 8, serviceMeanMs: 100 }),
    )
  })

  it('matches a multi-server node', () => {
    const runs = runMany({ servers: 2, serviceMeanMs: 100, capacity: 6, arrivalRatePerSecond: 18 })
    expectMatchesReference(
      runs,
      mmckReference({ servers: 2, capacity: 6, arrivalRatePerSecond: 18, serviceMeanMs: 100 }),
    )
  })

  it('matches Erlang B when capacity equals servers', () => {
    const runs = runMany({ servers: 2, serviceMeanMs: 100, capacity: 2, arrivalRatePerSecond: 10 })
    const offeredLoad = (10 * 100) / 1000
    expectInside(
      meanConfidenceInterval(runs.map((run) => run.rejected / run.arrivals)),
      erlangB(2, offeredLoad),
    )
  })
})
