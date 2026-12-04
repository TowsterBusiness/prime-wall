import { describe, expect, it } from 'vitest'
import { firstPrimes, MAX_FACTORS } from './levels'
import { type GameState, initialState, reducer, remaining } from './state'

const start = (seed = 42) => reducer(initialState, { type: 'start', seed })

function smallestFactor(state: GameState): number {
  return firstPrimes(state.level.primeCount).find((p) => remaining(state) % p === 0)!
}

function solve(state: GameState): GameState {
  while (state.status === 'playing') state = reducer(state, { type: 'pick', prime: smallestFactor(state) })
  return state
}

/** The first `count` questions of a perfect game. */
function questions(count: number, seed = 42): GameState[] {
  const states = [start(seed)]
  while (states.length < count) {
    states.push(reducer(solve(states.at(-1)!), { type: 'nextWall' }))
  }
  return states
}

describe('level-up algorithm', () => {
  const played = questions(90)
  const at = (score: number) => {
    const state = played.find((s) => s.score === score)!
    return [state.level.factorCount, state.level.primeCount]
  }

  it.each([
    [0, 2, 3],
    [8, 2, 3],
    [10, 3, 3],
    [22, 3, 3],
    [25, 4, 3],
    [41, 4, 3],
    [45, 2, 4],
    [53, 2, 4],
    [55, 3, 4],
    [67, 3, 4],
    [70, 4, 4],
    [86, 4, 4],
    [90, 2, 5],
    [135, 2, 6],
    [180, 2, 7],
    [225, 5, 7],
    [230, 6, 7],
  ])('at score %i asks for %i factors from %i primes', (score, factors, primes) => {
    expect(at(score)).toEqual([factors, primes])
  })

  it('stops growing while numbers are still exact', () => {
    const last = questions(200).at(-1)!
    expect(last.level).toEqual({ factorCount: MAX_FACTORS, primeCount: 7 })
    expect(Number.isSafeInteger(last.target)).toBe(true)
  })

  it('builds each number from exactly that many of the primes in play', () => {
    for (const state of questions(120, 7)) {
      const solved = solve(state)
      expect(solved.status).toBe('breaking')
      expect(solved.picked).toHaveLength(state.level.factorCount)
    }
  })
})

describe('reducer', () => {
  it('adds a point and a second per correct prime', () => {
    let state = start()
    state = reducer(state, { type: 'pick', prime: smallestFactor(state) })
    expect(state).toMatchObject({ status: 'playing', timeLeft: 21, score: 1 })
    state = reducer(state, { type: 'pick', prime: smallestFactor(state) })
    expect(state).toMatchObject({ status: 'breaking', timeLeft: 22, score: 2 })
  })

  it('ends the game on a wrong prime', () => {
    const state = reducer(start(), { type: 'pick', prime: 7 })
    expect(state).toMatchObject({ status: 'over', overReason: { type: 'wrong', prime: 7 } })
    expect(reducer(state, { type: 'pick', prime: 2 })).toBe(state)
  })

  it('ends the game when time runs out', () => {
    const state = reducer(start(), { type: 'tick', seconds: 25 })
    expect(state).toMatchObject({ status: 'over', timeLeft: 0, overReason: { type: 'time' } })
  })
})
