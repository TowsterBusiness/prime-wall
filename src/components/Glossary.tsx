import { useEffect, useMemo, useRef, useState } from 'react'
import { glossary } from '../game/glossary'
import { MAX_FACTORS, START_FACTORS } from '../game/levels'

const COUNTS = Array.from({ length: MAX_FACTORS - START_FACTORS + 1 }, (_, i) => START_FACTORS + i)

export function Glossary({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [count, setCount] = useState(START_FACTORS)
  const entries = useMemo(() => glossary(count), [count])

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])

  return (
    <dialog ref={dialog} className="glossary" aria-label="Glossary" onClose={onClose}>
      <header>
        <h2>Glossary</h2>
        <button type="button" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </header>
      <label>
        Factors
        <select
          value={count}
          onChange={(event) => {
            setCount(Number(event.target.value))
            list.current?.scrollTo(0, 0)
          }}
        >
          {COUNTS.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <ul ref={list}>
        {entries.map(({ product, factors }) => (
          <li key={product}>
            <strong>{product}</strong>
            <span>{factors.join(' × ')}</span>
          </li>
        ))}
      </ul>
    </dialog>
  )
}
