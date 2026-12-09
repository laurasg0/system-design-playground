import type { LoggedEvent, SimulationEvent } from '../../engine'

export interface Point {
  readonly timeMs: number
  readonly value: number
}

export function queueSeries(
  events: readonly LoggedEvent<SimulationEvent>[],
  node: 'api' | 'db',
): Point[] {
  const points: Point[] = [{ timeMs: 0, value: 0 }]
  let queue = 0
  for (const entry of events) {
    const event = entry.event
    if (node === 'api') {
      if (event.kind === 'request-generated') {
        queue += 1
      } else if (event.kind === 'api-rejected' || event.kind === 'api-service-start') {
        queue -= 1
      }
    } else if (event.kind === 'db-arrival') {
      queue += 1
    } else if (event.kind === 'db-rejected' || event.kind === 'db-service-start') {
      queue -= 1
    }
    points.push({ timeMs: entry.time, value: queue })
  }
  return points
}

export function latencySeries(events: readonly LoggedEvent<SimulationEvent>[]): Point[] {
  const generatedAt = new Map<number, number>()
  const points: Point[] = []
  for (const entry of events) {
    const event = entry.event
    if (event.kind === 'request-generated') {
      generatedAt.set(event.requestId, entry.time)
    } else if (event.kind === 'request-completed') {
      const start = generatedAt.get(event.requestId)
      if (start === undefined) {
        throw new Error(`request ${event.requestId} completed without being generated`)
      }
      points.push({ timeMs: entry.time, value: entry.time - start })
    }
  }
  return points
}

export function downsample(points: readonly Point[], maxPoints = 240): Point[] {
  if (points.length <= maxPoints) {
    return [...points]
  }
  const stride = Math.ceil(points.length / maxPoints)
  return points.filter((_, index) => index % stride === 0)
}
