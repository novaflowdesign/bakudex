import { useEffect, useMemo, useRef, useState } from 'react'
import { useData } from '../../data/dataContext'
import type { Bakugan } from '../../data/types'
import { ATTRIBUTES, TYPE_LABELS } from '../../lib/labels'
import type { Attribute, BakuganType } from '../../progress/types'

type Selection = { kind: 'existing'; bakugan: Bakugan } | { kind: 'new'; name: string; type: BakuganType }

const MAX_SUGGESTIONS = 6

/**
 * Fast entry flow: type → pick suggestion (or create) → tap attribute → done.
 * The field resets and keeps focus, ready for the next Bakugan.
 */
export function AddAppearance({ episodeId }: { episodeId: string }) {
  const { data, addAppearance, notify } = useData()
  const [query, setQuery] = useState('')
  const [selection, setSelection] = useState<Selection | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  // The input is unmounted while attributes are shown, so focus it after it
  // re-renders (not inside reset(), when it does not exist yet).
  const [refocus, setRefocus] = useState(false)

  useEffect(() => {
    if (refocus && !selection) {
      inputRef.current?.focus()
      setRefocus(false)
    }
  }, [refocus, selection])

  const q = query.trim().toLowerCase()

  const suggestions = useMemo(() => {
    if (!q) return []
    return data.bakugans
      .filter((b) => b.name.toLowerCase().includes(q))
      .sort((a, b) => {
        const aStarts = a.name.toLowerCase().startsWith(q) ? 0 : 1
        const bStarts = b.name.toLowerCase().startsWith(q) ? 0 : 1
        return aStarts - bStarts || a.name.localeCompare(b.name, 'pl')
      })
      .slice(0, MAX_SUGGESTIONS)
  }, [data.bakugans, q])

  const exactMatch = data.bakugans.some((b) => b.name.toLowerCase() === q)

  // Attributes of the selected Bakugan already present in this episode.
  const presentAttributes = useMemo(() => {
    if (selection?.kind !== 'existing') return new Set<Attribute>()
    const variantIds = new Set(
      data.appearances.filter((a) => a.episode_id === episodeId).map((a) => a.variant_id),
    )
    return new Set(
      data.variants
        .filter((v) => v.bakugan_id === selection.bakugan.id && variantIds.has(v.id))
        .map((v) => v.attribute),
    )
  }, [data.appearances, data.variants, episodeId, selection])

  function reset() {
    setQuery('')
    setSelection(null)
    setRefocus(true)
  }

  function pickAttribute(attribute: Attribute) {
    if (!selection) return
    const ok = addAppearance({
      episodeId,
      attribute,
      bakugan:
        selection.kind === 'existing'
          ? { id: selection.bakugan.id }
          : { name: selection.name, type: selection.type },
    })
    if (!ok) notify('Ten wariant już jest w odcinku.')
    reset()
  }

  if (selection) {
    return (
      <div className="add-box">
        <div className="add-box__selected">
          <span className="add-box__name">
            {selection.kind === 'existing' ? selection.bakugan.name : selection.name}
            {selection.kind === 'existing' && selection.bakugan.type !== 'bakugan' && (
              <span className="muted small"> · {TYPE_LABELS[selection.bakugan.type]}</span>
            )}
            {selection.kind === 'new' && <span className="muted small"> · nowy</span>}
          </span>
          <button className="icon-btn" onClick={reset} aria-label="Anuluj">
            ✕
          </button>
        </div>

        {selection.kind === 'new' && (
          <div className="segmented" role="radiogroup" aria-label="Typ">
            {(Object.keys(TYPE_LABELS) as BakuganType[]).map((t) => (
              <button
                key={t}
                role="radio"
                aria-checked={selection.type === t}
                className={`segmented__item${selection.type === t ? ' segmented__item--on' : ''}`}
                onClick={() => setSelection({ ...selection, type: t })}
              >
                {TYPE_LABELS[t]}
              </button>
            ))}
          </div>
        )}

        <div className="attr-grid">
          {ATTRIBUTES.map((a) => {
            const present = presentAttributes.has(a.id)
            return (
              <button
                key={a.id}
                className="attr-btn"
                style={{ background: a.color, color: a.ink }}
                disabled={present}
                onClick={() => pickAttribute(a.id)}
              >
                {a.label}
                {present && ' ✓'}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="add-box">
      <input
        ref={inputRef}
        type="search"
        placeholder="Dodaj Bakugana…"
        autoComplete="off"
        autoCapitalize="words"
        enterKeyHint="go"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || !q) return
          e.preventDefault()
          if (suggestions[0]) setSelection({ kind: 'existing', bakugan: suggestions[0] })
          else setSelection({ kind: 'new', name: query.trim(), type: 'bakugan' })
        }}
      />
      {q && (
        <ul className="suggestions">
          {suggestions.map((b) => (
            <li key={b.id}>
              <button onClick={() => setSelection({ kind: 'existing', bakugan: b })}>
                {b.name}
                {b.type !== 'bakugan' && <span className="muted small"> · {TYPE_LABELS[b.type]}</span>}
              </button>
            </li>
          ))}
          {!exactMatch && (
            <li>
              <button
                className="suggestions__create"
                onClick={() => setSelection({ kind: 'new', name: query.trim(), type: 'bakugan' })}
              >
                + Utwórz „{query.trim()}”
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
