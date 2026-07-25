import type { Rng } from './types'

const LCG_MULTIPLIER = 1664525
const LCG_INCREMENT = 1013904223
const LCG_MODULUS = 0x100000000

export function createMathRng(): Rng {
  return { next: () => Math.random() }
}

/** Deterministic LCG for tests */
export function createSeededRng(seed: number): Rng {
  let state = seed >>> 0
  return {
    next: () => {
      state = (LCG_MULTIPLIER * state + LCG_INCREMENT) >>> 0
      return state / LCG_MODULUS
    },
  }
}
