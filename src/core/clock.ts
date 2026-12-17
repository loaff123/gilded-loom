export const STEP = 1 / 120

export class Clock {
  private carry = 0

  advance(seconds: number, step: () => void) {
    this.carry += Math.max(0, Math.min(seconds, .1))
    while (this.carry + 1e-12 >= STEP) {
      step()
      this.carry -= STEP
    }
  }

  reset() { this.carry = 0 }
}

export function randomSeed(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
