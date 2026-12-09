export interface NodeSnapshot {
  readonly inService: number
  readonly queueLength: number
  readonly capacity: number
  readonly utilization: number | undefined
}

export type NodeState = 'normal' | 'saturated' | 'full'

const SATURATION_UTILIZATION = 0.8

export function nodeState(snapshot: NodeSnapshot): NodeState {
  if (snapshot.inService + snapshot.queueLength >= snapshot.capacity) {
    return 'full'
  }
  if (snapshot.queueLength > 0 || (snapshot.utilization ?? 0) >= SATURATION_UTILIZATION) {
    return 'saturated'
  }
  return 'normal'
}
