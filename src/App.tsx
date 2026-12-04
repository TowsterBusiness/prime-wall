import { type CSSProperties, useCallback, useEffect, useReducer, useState } from 'react'
import { playBreak, playFail, playHit, unlockSound } from './audio/sfx'
import { Burst } from './components/Burst'
import { Music } from './components/Music'
import { type AssetStatus, GameCanvas } from './components/GameCanvas'
import { levelFor, START_TIME } from './game/levels'
import { currentTarget, initialState, reducer, remaining } from './game/state'

const BREAK_MS = 900
/** The 2D explosion is shorter than the wall falling, so move on sooner. */
const PLAIN_BREAK_MS = 550
const ANIMATE_KEY = 'prime-wall-3d'
/** Ignore restart input briefly, so a hurried tap does not skip the game over screen. */
const RESTART_DELAY_MS = 600
const BEST_KEY = 'prime-wall-best'

function loadBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0
  } catch {
    return 0
  }
}

function loadAnimate(): boolean {
  try {
    return localStorage.getItem(ANIMATE_KEY) === 'on'
  } catch {
    return false
  }
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const [best, setBest] = useState(loadBest)
  const [canRestart, setCanRestart] = useState(true)
  const [animate, setAnimate] = useState(loadAnimate)
  const [sceneAssets, setAssets] = useState<AssetStatus>('loading')
  // Only the 3D scene has anything to load.
  const assets: AssetStatus = animate ? sceneAssets : 'ready'
  const { status, score, picked, timeLeft, overReason } = state

  const [music, setMusic] = useState(false)
  const level = levelFor(state.wallIndex)
  const target = status === 'ready' ? null : currentTarget(state)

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
    const id = setTimeout(() => dispatch({ type: 'nextWall' }), animate ? BREAK_MS : PLAIN_BREAK_MS)
    return () => clearTimeout(id)
  }, [status, animate])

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
    if (status === 'playing' && picked.length > 0) playHit(picked.length)
    if (status === 'breaking') playBreak()
    if (status === 'over') playFail()
  }, [status, picked.length])

  // Keys 1-9 press the buttons in order.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      const prime = level.primes[Number(event.key) - 1]
      if (prime) dispatch({ type: 'pick', prime })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [level.primes])

  // After a loss the answer is filled in: correct picks first, then the ones still missing.
  const missed = status === 'over' ? factorise(remaining(state), level.primes) : []
  const toggleAnimate = () => {
    const next = !animate
    setAnimate(next)
    setAssets('loading')
    try {
      localStorage.setItem(ANIMATE_KEY, next ? 'on' : 'off')
    } catch {
      // The choice just isn't remembered.
    }
  }

  const label = target === null ? '?' : String(target)

  const slots = Array.from({ length: level.factorCount }, (_, i) => ({
    prime: picked[i] ?? missed[i - picked.length],
    missed: i >= picked.length,
  }))
  const wrong = overReason?.type === 'wrong' ? overReason.prime : null

  const action =
    assets === 'error'
      ? { label: 'Didn’t load. Retry', run: () => window.location.reload(), disabled: false }
      : assets === 'loading'
        ? { label: 'Loading…', run: start, disabled: true }
        : status === 'over'
          ? { label: 'Game over', run: start, disabled: !canRestart }
          : { label: 'Start', run: start, disabled: false }
  const showAction = status === 'ready' || status === 'over'

  return (
    <main className={`game ${music ? 'with-music' : ''}`}>
      {music && <Music />}
      <div className="stage">
        {animate ? (
          <GameCanvas
            status={status}
            game={state.game}
            wallIndex={state.wallIndex}
            label={label}
            hits={picked.length}
            onAssets={setAssets}
          />
        ) : (
          status !== 'breaking' && (
            // Remounted on each correct prime, to replay the pop.
            <div key={picked.length} className={`number ${status} ${picked.length ? 'hit' : ''}`}>
              {label}
            </div>
          )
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
            <button type="button" className="toggle right" aria-pressed={animate} onClick={toggleAnimate}>
              3D {animate ? 'on' : 'off'}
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
          style={{ '--rows': Math.ceil(level.primes.length / 2) } as CSSProperties}
        >
          {level.primes.map((prime) => (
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
          onClick={action.run}
          disabled={action.disabled}
        >
          {action.label}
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
