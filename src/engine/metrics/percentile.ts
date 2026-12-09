export function percentileNearestRank(samples: readonly number[], p: number): number | undefined {
  if (!(p > 0 && p <= 100)) {
    throw new RangeError('p must be in (0, 100]')
  }
  if (samples.length === 0) {
    return undefined
  }
  const sorted = [...samples].sort((a, b) => a - b)
  const rank = Math.ceil((p / 100) * sorted.length)
  return sorted[Math.max(rank, 1) - 1]
}
