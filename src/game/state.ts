import {
  firstLevel,
  type Level,
  levelUp,
  makeTarget,
  POINTS_PER_CORRECT,
  SECONDS_PER_CORRECT,
  START_TIME,
} from './levels'

export type Status = 'ready' | 'playing' | 'breaking' | 'over'

export interface GameState {
  status: Status
  /** One point per correct prime. */
  score: number
  wallIndex: number
  level: Level
  /** The number on the current wall. */
  target: number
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
  score: 0,
  wallIndex: 0,
  level: firstLevel,
  target: 1,
  picked: [],
  timeLeft: START_TIME,
  seed: 0,
  overReason: null,
}

/** What is still left to factor on the current wall. */
export function remaining(state: GameState): number {
  return state.picked.reduce((n, p) => n / p, state.target)
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'start': {
      const [target, seed] = makeTarget(firstLevel, action.seed)
      return { ...initialState, status: 'playing', target, seed }
    }
    case 'pick': {
      if (state.status !== 'playing') return state
      const left = remaining(state)
      if (left % action.prime !== 0) {
        return { ...state, status: 'over', overReason: { type: 'wrong', prime: action.prime } }
      }
      return {
        ...state,
        picked: [...state.picked, action.prime],
        timeLeft: state.timeLeft + SECONDS_PER_CORRECT,
        score: state.score + POINTS_PER_CORRECT,
        status: left === action.prime ? 'breaking' : 'playing',
      }
    }
    case 'tick': {
      // The clock is paused while a solved number explodes.
      if (state.status !== 'playing') return state
      const timeLeft = Math.max(0, state.timeLeft - action.seconds)
      if (timeLeft > 0) return { ...state, timeLeft }
      return { ...state, timeLeft, status: 'over', overReason: { type: 'time' } }
    }
    case 'nextWall': {
      if (state.status !== 'breaking') return state
      const level = levelUp(state.level, state.score)
      const [target, seed] = makeTarget(level, state.seed)
      return { ...state, status: 'playing', wallIndex: state.wallIndex + 1, level, target, seed, picked: [] }
    }
  }
}
