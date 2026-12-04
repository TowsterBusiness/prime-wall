export const START_TIME = 20
export const SECONDS_PER_CORRECT = 1
export const POINTS_PER_CORRECT = 1

export const START_FACTORS = 2
export const START_PRIMES = 3
/** 2 to 17. */
export const MAX_PRIMES = 7
/** 17^12 is the largest product that JavaScript numbers still hold exactly. */
export const MAX_FACTORS = 12
const LEVEL_UP_SCORE = 5
/** Reaching this many factors adds a prime instead, and starts over. */
const NEW_PRIME_AT = 5

export interface Level {
  /** How many primes (repeats allowed) multiply to make the wall number. */
  factorCount: number
  /** How many primes are shown as buttons. */
  primeCount: number
}

export const firstLevel: Level = { factorCount: START_FACTORS, primeCount: START_PRIMES }

/**
 * Run at the start of each question. A level-up happens only when the score is
 * exactly a multiple of 5 at that moment.
 */
export function levelUp(level: Level, score: number): Level {
  if (score === 0 || score % LEVEL_UP_SCORE !== 0) return level
  const factorCount = level.factorCount + 1
  if (factorCount % NEW_PRIME_AT === 0 && level.primeCount < MAX_PRIMES) {
    return { factorCount: START_FACTORS, primeCount: level.primeCount + 1 }
  }
  return { ...level, factorCount: Math.min(factorCount, MAX_FACTORS) }
}

export function firstPrimes(count: number): number[] {
  const primes: number[] = []
  for (let n = 2; primes.length < count; n++) {
    if (primes.every((p) => n % p !== 0)) primes.push(n)
  }
  return primes
}

/** Seeded generator (mulberry32), so the game reducer can stay pure. */
export function random(seed: number): [value: number, nextSeed: number] {
  const nextSeed = (seed + 0x6d2b79f5) | 0
  let t = nextSeed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, nextSeed]
}

/** The product of `factorCount` primes, each picked at random from those in play. */
export function makeTarget(level: Level, seed: number): [target: number, nextSeed: number] {
  const primes = firstPrimes(level.primeCount)
  let target = 1
  for (let i = 0; i < level.factorCount; i++) {
    const [value, next] = random(seed)
    seed = next
    target *= primes[Math.floor(value * primes.length)]
  }
  return [target, seed]
}
