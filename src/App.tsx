import { type CSSProperties, useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import { playBreak, playFail, playHit, setSoundEnabled, unlockSound } from './audio/sfx'
import { Burst } from './components/Burst'
import { Music } from './components/Music'
import { firstPrimes, START_TIME } from './game/levels'
import { initialState, reducer, remaining } from './game/state'

/** How long a solved number takes to explode before the next one appears. */
const BREAK_MS = 550
/** Ignore restart input briefly, so a hurried tap does not skip the game over screen. */
const RESTART_DELAY_MS = 600
// Scores count correct primes; the older 'prime-wall-best' counted walls.
const BEST_KEY = 'prime-wall-best-points'

function loadBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0
  } catch {
    return 0
  }
}

const EFFECTS_KEY = 'prime-wall-effects'

function loadEffects(): boolean {
  try {
    return localStorage.getItem(EFFECTS_KEY) !== 'off'
  } catch {
    return true
  }
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const [best, setBest] = useState(loadBest)
  const [canRestart, setCanRestart] = useState(true)
  const { status, score, picked, timeLeft, overReason } = state
  const [music, setMusic] = useState(false)
  const [effects, setEffects] = useState(loadEffects)
  const { factorCount, primeCount } = state.level
  const primes = useMemo(() => firstPrimes(primeCount), [primeCount])
  const target = status === 'ready' ? null : state.target

  const start = useCallback(() => {
    dispatch({ type: 'start', seed: Math.floor(Math.random() * 2 ** 31) })
  }, [])

  useEffect(() => {
    if (status !== 'playing') return
    let last = performance.now()
    const tick = () => {
      const now = performance.now()
      dispatch({ type: 'tick', seconds: (now - last) / 1000 })
      last = now
    }
    const id = setInterval(tick, 50)
    return () => clearInterval(id)
  }, [status])

  useEffect(() => {
    if (status !== 'breaking') return
    const id = setTimeout(() => dispatch({ type: 'nextWall' }), BREAK_MS)
    return () => clearTimeout(id)
  }, [status])

  useEffect(() => {
    if (status !== 'over') return
    setCanRestart(false)
    const id = setTimeout(() => setCanRestart(true), RESTART_DELAY_MS)
    return () => clearTimeout(id)
  }, [status])

  useEffect(() => {
    if (score <= best) return
    setBest(score)
    try {
      localStorage.setItem(BEST_KEY, String(score))
    } catch {
      // Storage can be unavailable (private browsing); the best score just isn't kept.
    }
  }, [score, best])

  useEffect(unlockSound, [])

  useEffect(() => {
    setSoundEnabled(effects)
    try {
      localStorage.setItem(EFFECTS_KEY, effects ? 'on' : 'off')
    } catch {
      // The choice just isn't remembered.
    }
  }, [effects])

  useEffect(() => {
    if (status === 'playing' && picked.length > 0) playHit(picked.length)
    if (status === 'breaking') playBreak()
    if (status === 'over') playFail()
  }, [status, picked.length])

  // Keys 1-9 press the buttons in order.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      const prime = primes[Number(event.key) - 1]
      if (prime) dispatch({ type: 'pick', prime })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [primes])

  // After a loss the answer is filled in: correct picks first, then the ones still missing.
  const missed = status === 'over' ? factorise(remaining(state), primes) : []
  const label = target === null ? '?' : String(target)

  const slots = Array.from({ length: factorCount }, (_, i) => ({
    prime: picked[i] ?? missed[i - picked.length],
    missed: i >= picked.length,
  }))
  const wrong = overReason?.type === 'wrong' ? overReason.prime : null

  const showAction = status === 'ready' || status === 'over'

  return (
    <main
      className={`game ${music ? 'with-music' : ''}`}
      // Long numbers are set smaller so they fit across the screen.
      style={{ '--digits': label.length } as CSSProperties}
    >
      {music && <Music />}
      <div className="stage">
        {status !== 'breaking' && (
          // Remounted on each correct prime, to replay the pop.
          <div key={picked.length} className={`number ${status} ${picked.length ? 'hit' : ''}`}>
            {label}
          </div>
        )}

        {status === 'playing' && picked.length > 0 && (
          <Burst key={`${state.wallIndex}-${picked.length}`} pieces={12} reach={34} />
        )}
        {status === 'breaking' && <Burst key={state.wallIndex} pieces={44} reach={80} text={label} />}

        {/* Hidden during play, where a stray tap would cost time. */}
        {(status === 'ready' || status === 'over') && (
          <>
            <button
              type="button"
              className="toggle left"
              aria-pressed={music}
              onClick={() => setMusic(!music)}
            >
              Music {music ? 'on' : 'off'}
            </button>
            <button
              type="button"
              className="toggle right"
              aria-pressed={effects}
              onClick={() => setEffects(!effects)}
            >
              Effects {effects ? 'on' : 'off'}
            </button>
          </>
        )}

        {status !== 'ready' && (
          <header className="hud">
            <div className={`timer ${status === 'playing' && timeLeft <= 5 ? 'low' : ''}`}>
              <span>Time {Math.ceil(timeLeft)}</span>
              <div className="bar">
                <div style={{ width: `${Math.min(100, (timeLeft / START_TIME) * 100)}%` }} />
              </div>
            </div>
            <div className="points">
              <span>
                <strong>{score}</strong> pt
              </span>
              {best > 0 && <span>Best {best}</span>}
            </div>
          </header>
        )}
      </div>

      <footer className="controls">
        <div
          className="answer"
          aria-live="polite"
          aria-label={target === null ? 'Factors' : `Factors of ${target}`}
        >
          {slots.map((slot, i) => (
            <span key={i} className="term">
              {i > 0 && <i>×</i>}
              <span className={`slot ${slot.missed ? 'missed' : ''}`}>{slot.prime}</span>
            </span>
          ))}
        </div>
        <div
          className="buttons"
          style={{ '--rows': Math.ceil(primes.length / 2) } as CSSProperties}
        >
          {primes.map((prime) => (
            <button
              key={prime}
              type="button"
              className={prime === wrong ? 'wrong' : ''}
              disabled={status !== 'playing'}
              onPointerDown={(event) => {
                if (event.button === 0) dispatch({ type: 'pick', prime })
              }}
              // Keyboard activation (Enter/Space) arrives as a click with no pointer.
              onClick={(event) => {
                if (event.detail === 0) dispatch({ type: 'pick', prime })
              }}
            >
              {prime}
            </button>
          ))}
        </div>
        {/* Keeps its space while hidden, so the layout doesn't jump when a game starts. */}
        <button
          type="button"
          className={`action ${showAction ? '' : 'hidden'}`}
          onClick={start}
          disabled={status === 'over' && !canRestart}
        >
          {status === 'over' ? 'Game over' : 'Start'}
        </button>
      </footer>
    </main>
  )
}

function factorise(n: number, primes: number[]): number[] {
  const factors: number[] = []
  for (const p of primes) {
    for (; n % p === 0; n /= p) factors.push(p)
  }
  return factors
}
