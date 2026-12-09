export class SimClock {
  private current = 0

  get now(): number {
    return this.current
  }

  advanceTo(time: number): void {
    if (!Number.isFinite(time) || time < this.current) {
      throw new RangeError('simulated time must be finite and cannot move backwards')
    }
    this.current = time
  }
}
