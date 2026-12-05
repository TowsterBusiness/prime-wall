import { firstPrimes, MAX_PRIMES } from './levels'

export interface Entry {
  product: number
  /** Smallest first. */
  factors: number[]
}

/**
 * Every number made from `factorCount` of the game's primes, in ascending order.
 * Numbers ending in 0 are left out: they are just 2 × 5 times a shorter entry.
 */
export function glossary(factorCount: number): Entry[] {
  const primes = firstPrimes(MAX_PRIMES)
  const entries: Entry[] = []
  const add = (from: number, product: number, factors: number[]) => {
    if (product % 10 === 0) return
    if (factors.length === factorCount) {
      entries.push({ product, factors })
      return
    }
    for (let i = from; i < primes.length; i++) add(i, product * primes[i], [...factors, primes[i]])
  }
  add(0, 1, [])
  return entries.sort((a, b) => a.product - b.product)
}
