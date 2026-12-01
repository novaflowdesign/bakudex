import { useState } from 'react'
import { useAuth } from '../auth/authContext'
import { FileButton } from '../components/PhotoSheet'
import { useData } from '../data/dataContext'
import { AttributeIcon } from '../components/VariantThumb'
import { useImages } from '../images/imagesContext'
import { clearUrlCache } from '../images/urlCache'
import { ATTRIBUTES } from '../lib/labels'
import { supabase } from '../lib/supabase'
import type { Attribute } from '../progress/types'

export function SettingsPage() {
  const { session } = useAuth()
  return (
    <section>
      <h1 className="page-title">Ustawienia</h1>

      <h2 className="section-title">Ikonki atrybutów</h2>
      <p className="muted small">
        Symbole atrybutów (np. zapisane z wiki) widoczne na przyciskach, przy nazwach i w rogu miniaturek. Najlepiej
        PNG z przezroczystym tłem.
      </p>
      <ul className="icon-settings">
        {ATTRIBUTES.map((a) => (
          <AttributeIconRow key={a.id} attribute={a.id} label={a.label} color={a.color} />
        ))}
      </ul>

      <h2 className="section-title">Konto</h2>
      <p className="muted">Zalogowano jako {session?.user.email}</p>
      <button
        className="btn"
        onClick={() => {
          clearUrlCache()
          supabase.auth.signOut()
        }}
      >
        Wyloguj się
      </button>
    </section>
  )
}

function AttributeIconRow({ attribute, label, color }: { attribute: Attribute; label: string; color: string }) {
  const { attributeIcons, setAttributeIcon } = useImages()
  const { notify } = useData()
  const [busy, setBusy] = useState(false)
  const has = !!attributeIcons[attribute]

  async function run(file: File | null) {
    setBusy(true)
    try {
      await setAttributeIcon(attribute, file)
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Nie udało się przetworzyć ikonki.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="icon-settings__row">
      <span className="icon-settings__icon">
        <AttributeIcon attribute={attribute} size={36} fallback="dot" />
      </span>
      <span className="icon-settings__label" style={{ color }}>
        {label}
      </span>
      <FileButton small label={busy ? '…' : has ? 'Zmień' : 'Wgraj'} disabled={busy} onFile={run} />
      {has && (
        <button className="btn btn--small btn--ghost-danger" disabled={busy} onClick={() => run(null)} aria-label={`Usuń ikonkę ${label}`}>
          ✕
        </button>
      )}
    </li>
  )
}
