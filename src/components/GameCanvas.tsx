import { useEffect, useRef, useState } from 'react'
import type { Status } from '../game/state'
import { WallScene } from '../scene/WallScene'

export type AssetStatus = 'loading' | 'ready' | 'error'

interface Props {
  status: Status
  game: number
  wallIndex: number
  label: string
  /** Correct primes picked on this wall. */
  hits: number
  onAssets: (status: AssetStatus) => void
}

export function GameCanvas({ status, game, wallIndex, label, hits, onAssets }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const scene = useRef<WallScene | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let active = true
    const fail = (error: unknown) => {
      console.error(error)
      if (active) onAssets('error')
    }
    try {
      scene.current = new WallScene(container.current!)
      scene.current.load().then(() => {
        if (!active) return
        setLoaded(true)
        onAssets('ready')
      }, fail)
    } catch (error) {
      // WebGL can be unavailable.
      fail(error)
    }
    return () => {
      active = false
      scene.current?.dispose()
      scene.current = null
    }
  }, [onAssets])

  // Redrawn once loaded, so the number uses the web font.
  useEffect(() => {
    scene.current?.showWall(label)
  }, [game, wallIndex, label, loaded])

  useEffect(() => {
    // The final pick is animated by breakWall instead.
    if (hits > 0 && status === 'playing') scene.current?.strike()
  }, [hits])

  useEffect(() => {
    if (status === 'breaking') scene.current?.breakWall()
    if (status === 'over') scene.current?.rejectWall()
  }, [status])

  return <div className="canvas" ref={container} />
}
