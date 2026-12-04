import { levelFor, makeSet, SECONDS_PER_CORRECT, START_TIME } from './levels'

export type Status = 'ready' | 'playing' | 'breaking' | 'over'

export interface GameState {
  status: Status
  /** Counts games, so a restart is distinguishable from the previous game. */
  game: number
  /** Walls broken. Also the index of the wall currently being solved while playing. */
  score: number
  wallIndex: number
  /** Wall numbers for the current set of rounds. */
  targets: number[]
  /** Correct primes picked for the current wall. */
  picked: number[]
  timeLeft: number
  seed: number
  overReason: { type: 'time' } | { type: 'wrong'; prime: number } | null
}

export type Action =
  | { type: 'start'; seed: number }
  | { type: 'pick'; prime: number }
  | { type: 'tick'; seconds: number }
  | { type: 'nextWall' }

export const initialState: GameState = {
  status: 'ready',
  game: 0,
  score: 0,
  wallIndex: 0,
  targets: [],
  picked: [],
  timeLeft: START_TIME,
  seed: 0,
  overReason: null,
}

export function currentTarget(state: GameState): number {
  return state.targets[levelFor(state.wallIndex).round]
}

/** What is still left to factor on the current wall. */
export function remaining(state: GameState): number {
  return state.picked.reduce((n, p) => n / p, currentTarget(state))
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'start': {
      const [targets, seed] = makeSet(levelFor(0), action.seed)
      return { ...initialState, status: 'playing', game: state.game + 1, targets, seed }
    }
    case 'pick': {
      if (state.status !== 'playing') return state
      const left = remaining(state)
      if (left % action.prime !== 0) {
        return { ...state, status: 'over', overReason: { type: 'wrong', prime: action.prime } }
      }
      const broke = left === action.prime
      return {
        ...state,
        picked: [...state.picked, action.prime],
        timeLeft: state.timeLeft + SECONDS_PER_CORRECT,
        score: broke ? state.score + 1 : state.score,
        status: broke ? 'breaking' : 'playing',
      }
    }
    case 'tick': {
      // The clock is paused while a wall is breaking.
      if (state.status !== 'playing') return state
      const timeLeft = Math.max(0, state.timeLeft - action.seconds)
      if (timeLeft > 0) return { ...state, timeLeft }
      return { ...state, timeLeft, status: 'over', overReason: { type: 'time' } }
    }
    case 'nextWall': {
      if (state.status !== 'breaking') return state
      const wallIndex = state.wallIndex + 1
      const level = levelFor(wallIndex)
      const [targets, seed] = level.round === 0 ? makeSet(level, state.seed) : [state.targets, state.seed]
      return { ...state, status: 'playing', wallIndex, targets, seed, picked: [] }
    }
  }
}
