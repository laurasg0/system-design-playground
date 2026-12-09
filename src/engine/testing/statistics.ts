const T_CRITICAL_95: readonly number[] = [
  12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145,
  2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052, 2.048,
  2.045, 2.042,
]

export interface ConfidenceInterval {
  readonly mean: number
  readonly halfWidth: number
}

export function meanConfidenceInterval(samples: readonly number[]): ConfidenceInterval {
  if (samples.length < 2) {
    throw new RangeError('at least two samples are required')
  }
  const mean = samples.reduce((sum, value) => sum + value, 0) / samples.length
  const variance =
    samples.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (samples.length - 1)
  const standardError = Math.sqrt(variance / samples.length)
  const t = T_CRITICAL_95[samples.length - 2] ?? 1.96
  return { mean, halfWidth: t * standardError }
}

export function required(value: number | undefined): number {
  if (value === undefined) {
    throw new Error('expected a defined metric')
  }
  return value
}
