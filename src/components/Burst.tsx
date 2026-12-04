import { type CSSProperties, useState } from 'react'

interface Props {
  /** Number of fragments. */
  pieces: number
  /** How far they travel, relative to the stage size. */
  reach: number
  /** Digits that fly apart along with the fragments. */
  text?: string
}

const between = (min: number, max: number) => min + Math.random() * (max - min)

function flight(angle: number, distance: number, size?: number): CSSProperties {
  return {
    '--x': `${Math.cos(angle) * distance}cqmin`,
    '--y': `${Math.sin(angle) * distance}cqmin`,
    '--turn': `${between(-540, 540)}deg`,
    '--size': size && `${size}px`,
  } as CSSProperties
}

/** A one-off explosion. Remount it (change its key) to play it again. */
export function Burst({ pieces, reach, text }: Props) {
  const [shards] = useState(() =>
    Array.from({ length: pieces }, (_, i) =>
      flight((i / pieces) * Math.PI * 2 + between(-0.3, 0.3), between(0.5, 1) * reach, between(6, 18)),
    ),
  )
  const [digits] = useState(() => {
    const letters = [...(text ?? '')]
    return letters.map((letter, i) => {
      const side = i - (letters.length - 1) / 2
      return { letter, style: flight(Math.atan2(between(-1, 0.6), side * 0.8), between(45, 75)) }
    })
  })

  return (
    <div className="burst" aria-hidden="true">
      {shards.map((style, i) => (
        <i key={i} style={style} />
      ))}
      {digits.length > 0 && (
        <div className="digits">
          {digits.map(({ letter, style }, i) => (
            <span key={i} style={style}>
              {letter}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
