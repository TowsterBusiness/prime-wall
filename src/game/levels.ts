export const START_TIME = 20
export const SECONDS_PER_CORRECT = 1
export const ROUNDS_PER_SET = 2
/** How many primes multiply to make the wall number, in the order the sets are played. */
export const FACTOR_COUNTS = [2, 3, 4]
export const STARTING_PRIME_COUNT = 3

export interface Level {
  /** Primes shown as buttons. */
  primes: number[]
  /** How many of them (repeats allowed) make up the wall number. */
  factorCount: number
  /** 0-based round within the current set. */
  round: number
}

export function firstPrimes(count: number): number[] {
  const primes: number[] = []
  for (let n = 2; primes.length < count; n++) {
    if (primes.every((p) => n % p !== 0)) primes.push(n)
  }
  return primes
}

export function levelFor(wallIndex: number): Level {
  const set = Math.floor(wallIndex / ROUNDS_PER_SET)
  const stage = Math.floor(set / FACTOR_COUNTS.length)
  return {
    primes: firstPrimes(STARTING_PRIME_COUNT + stage),
    factorCount: FACTOR_COUNTS[set % FACTOR_COUNTS.length],
    round: wallIndex % ROUNDS_PER_SET,
  }
}

/** Seeded generator (mulberry32), so the game reducer can stay pure. */
export function random(seed: number): [value: number, nextSeed: number] {
  const nextSeed = (seed + 0x6d2b79f5) | 0
  let t = nextSeed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, nextSeed]
}

/** Every distinct number made from `count` of the primes, repeats allowed. */
export function possibleTargets(primes: number[], count: number): number[] {
  if (count === 0) return [1]
  return primes.flatMap((p, i) => possibleTargets(primes.slice(i), count - 1).map((rest) => p * rest))
}

/** The wall numbers for one set: no number appears twice within it. */
export function makeSet(level: Level, seed: number): [targets: number[], nextSeed: number] {
  const pool = possibleTargets(level.primes, level.factorCount)
  const targets: number[] = []
  while (targets.length < ROUNDS_PER_SET) {
    const [value, next] = random(seed)
    seed = next
    targets.push(...pool.splice(Math.floor(value * pool.length), 1))
  }
  return [targets, seed]
}
