import { useMemo, useRef, useState } from 'react'
import { useData, type BakuganRef } from '../data/dataContext'
import type { Bakugan } from '../data/types'
import { ATTRIBUTES, TYPE_LABELS } from '../lib/labels'
import type { Attribute, BakuganType } from '../progress/types'
import { AttributeLabel } from './VariantThumb'

type Selection = { kind: 'existing'; bakugan: Bakugan } | { kind: 'new'; name: string; type: BakuganType }

const MAX_SUGGESTIONS = 6

export interface BakuganPickerProps {
  placeholder: string
  /** Called with the chosen Bakugan (existing or to be created) and attribute. */
  onPick(bakugan: BakuganRef, attribute: Attribute, name: string): void
  /** Attributes to show as already done (disabled with ✓) for an existing Bakugan. */
  doneAttributes?(bakuganId: string): Set<Attribute>
}

const NONE = new Set<Attribute>()

/**
 * Fast entry flow: type → pick suggestion (or create) → tap attribute → done.
 * The field resets and keeps focus, ready for the next Bakugan.
 * Shared by the episode screen (appearances) and the collection (owned items).
 */
export function BakuganPicker({ placeholder, onPick, doneAttributes }: BakuganPickerProps) {
  const { data } = useData()
  const [query, setQuery] = useState('')
  const [selection, setSelection] = useState<Selection | null>(null)
  // The input is unmounted while attributes are shown; when it mounts again
  // after a pick, the ref callback focuses it, ready for the next entry.
  const refocus = useRef(false)
  const focusOnMount = (el: HTMLInputElement | null) => {
    if (el && refocus.current) {
      el.focus()
      refocus.current = false
    }
  }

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

  const presentAttributes =
    selection?.kind === 'existing' && doneAttributes ? doneAttributes(selection.bakugan.id) : NONE

  function reset() {
    setQuery('')
    setSelection(null)
    refocus.current = true
  }

  function pickAttribute(attribute: Attribute) {
    if (!selection) return
    if (selection.kind === 'existing') {
      onPick({ id: selection.bakugan.id }, attribute, selection.bakugan.name)
    } else {
      onPick({ name: selection.name, type: selection.type }, attribute, selection.name)
    }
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
                <AttributeLabel attribute={a.id} />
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
        ref={focusOnMount}
        type="search"
        placeholder={placeholder}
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
