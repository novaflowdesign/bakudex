import { useMemo, useState } from 'react'
import { BottomSheet } from '../../components/BottomSheet'
import { AttributeTag, VariantThumb } from '../../components/VariantThumb'
import { useData } from '../../data/dataContext'
import { parseBrawlText } from '../../import/parseBrawlText'
import type { Attribute } from '../../progress/types'

interface Candidate {
  key: string
  name: string
  attribute: Attribute
  /** Bakugan does not exist yet → will be created (type: Bakugan). */
  isNew: boolean
  /** Variant already appears in this episode → skipped. */
  inEpisode: boolean
}

/**
 * Import from a pasted episode / brawl description:
 * paste → detect → review checklist → add selected.
 */
export function ImportSheet({ episodeId, onClose }: { episodeId: string; onClose: () => void }) {
  const { data, addAppearance, notify } = useData()
  const [text, setText] = useState('')
  const [candidates, setCandidates] = useState<Candidate[] | null>(null)
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set())

  const lookup = useMemo(() => {
    const bakuganByName = new Map(data.bakugans.map((b) => [b.name.toLowerCase(), b]))
    const inEpisode = new Set(
      data.appearances.filter((a) => a.episode_id === episodeId).map((a) => a.variant_id),
    )
    return { bakuganByName, inEpisode }
  }, [data.bakugans, data.appearances, episodeId])

  function detect() {
    const result = parseBrawlText(text).map((d): Candidate => {
      const bakugan = lookup.bakuganByName.get(d.name.toLowerCase())
      const variant =
        bakugan && data.variants.find((v) => v.bakugan_id === bakugan.id && v.attribute === d.attribute)
      return {
        key: `${d.name.toLowerCase()}|${d.attribute}`,
        // Use the existing spelling when the Bakugan is already known.
        name: bakugan?.name ?? d.name,
        attribute: d.attribute,
        isNew: !bakugan,
        inEpisode: !!variant && lookup.inEpisode.has(variant.id),
      }
    })
    setCandidates(result)
    setUnchecked(new Set())
  }

  function toggle(key: string) {
    setUnchecked((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const selected = (candidates ?? []).filter((c) => !c.inEpisode && !unchecked.has(c.key))

  function confirm() {
    let added = 0
    for (const c of selected) {
      if (addAppearance({ episodeId, attribute: c.attribute, bakugan: { name: c.name, type: 'bakugan' } })) {
        added++
      }
    }
    notify(`Dodano ${added} ${added === 1 ? 'wariant' : 'wariantów'} do odcinka.`)
    onClose()
  }

  if (!candidates) {
    return (
      <BottomSheet title="Wykryj Bakugany w tekście" onClose={onClose}>
        <p className="muted small">
          Wklej opis odcinka lub walk z Bakugan wiki. Wyszukam pary „atrybut + nazwa”, np. „Darkus Fear
          Ripper”, i pokażę listę do zatwierdzenia.
        </p>
        <textarea
          className="import-text"
          rows={8}
          placeholder="Wklej tekst tutaj…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="sheet__actions">
          <button className="btn btn--primary" disabled={!text.trim()} onClick={detect}>
            Wykryj Bakugany
          </button>
        </div>
      </BottomSheet>
    )
  }

  return (
    <BottomSheet title="Do dodania" onClose={onClose}>
      {candidates.length === 0 ? (
        <p className="muted">Nie znaleziono żadnych Bakuganów z atrybutem w tym tekście.</p>
      ) : (
        <ul className="import-list">
          {candidates.map((c) => (
            <li key={c.key}>
              <label className={`import-item${c.inEpisode ? ' import-item--disabled' : ''}`}>
                <input
                  type="checkbox"
                  checked={!c.inEpisode && !unchecked.has(c.key)}
                  disabled={c.inEpisode}
                  onChange={() => toggle(c.key)}
                />
                <VariantThumb name={c.name} attribute={c.attribute} owned size={36} />
                <span className="appearance__text">
                  <span className="appearance__name">{c.name}</span>
                  <span className="small">
                    <AttributeTag attribute={c.attribute} />
                    {c.inEpisode && <span className="muted"> · już w odcinku</span>}
                    {!c.inEpisode && c.isNew && <span className="badge-new"> nowy</span>}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <div className="sheet__actions">
        <button className="btn btn--primary" disabled={selected.length === 0} onClick={confirm}>
          Dodaj ({selected.length})
        </button>
        <button className="btn" onClick={() => setCandidates(null)}>
          Wróć do tekstu
        </button>
      </div>
      {candidates.some((c) => c.isNew) && (
        <p className="muted small">Nowe Bakugany zostaną utworzone z typem „Bakugan”.</p>
      )}
    </BottomSheet>
  )
}
