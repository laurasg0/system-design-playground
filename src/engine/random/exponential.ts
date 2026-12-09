import type { Random } from './random'

const UNIT = 4294967296

export function sampleExponential(random: Random, mean: number): number {
  if (!Number.isFinite(mean) || !(mean > 0)) {
    throw new RangeError('mean must be positive and finite')
  }
  const raw = random()
  if (!(raw >= 0 && raw < 1)) {
    throw new RangeError('random must return a value in [0, 1)')
  }
  const u = (raw * UNIT + 0.5) / (UNIT + 1)
  return -mean * Math.log(1 - u)
}
