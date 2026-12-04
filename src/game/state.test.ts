import { describe, expect, it } from 'vitest'
import { levelFor, makeSet, possibleTargets, ROUNDS_PER_SET } from './levels'
import { currentTarget, GameState, initialState, reducer, remaining } from './state'

const start = () => reducer(initialState, { type: 'start', seed: 42 })

function smallestFactor(state: GameState): number {
  return levelFor(state.wallIndex).primes.find((p) => remaining(state) % p === 0)!
}

describe('levels', () => {
  it('starts with 2, 3, 5 and plays 2 rounds each of 2, 3 and 4 factors, then adds a prime', () => {
    const summary = [0, 2, 4, 6, 8, 10, 12].map((i) => {
      const l = levelFor(i)
      return `${l.primes.join(',')}x${l.factorCount}`
    })
    expect(summary).toEqual([
      '2,3,5x2',
      '2,3,5x3',
      '2,3,5x4',
      '2,3,5,7x2',
      '2,3,5,7x3',
      '2,3,5,7x4',
      '2,3,5,7,11x2',
    ])
  })

  it('lists targets with repeated primes', () => {
    expect(possibleTargets([2, 3], 2)).toEqual([4, 6, 9])
  })

  it('never repeats a number within a set', () => {
    for (let seed = 0; seed < 100; seed++) {
      const [targets] = makeSet(levelFor(0), seed)
      expect(targets).toHaveLength(ROUNDS_PER_SET)
      expect(new Set(targets).size).toBe(ROUNDS_PER_SET)
    }
  })
})

describe('reducer', () => {
  it('adds a second per correct prime and a point per wall', () => {
    let state = start()
    state = reducer(state, { type: 'pick', prime: smallestFactor(state) })
    expect(state).toMatchObject({ status: 'playing', timeLeft: 21, score: 0 })
    state = reducer(state, { type: 'pick', prime: smallestFactor(state) })
    expect(state).toMatchObject({ status: 'breaking', timeLeft: 22, score: 1 })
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

  it('can be played through many stages', () => {
    let state = start()
    while (state.score < 40) {
      expect(currentTarget(state)).toBeGreaterThan(1)
      while (state.status === 'playing') {
        state = reducer(state, { type: 'pick', prime: smallestFactor(state) })
      }
      expect(state.picked).toHaveLength(levelFor(state.wallIndex).factorCount)
      state = reducer(state, { type: 'nextWall' })
    }
    expect(state.wallIndex).toBe(40)
  })
})
