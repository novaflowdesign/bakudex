import { useState } from 'react'
import { useAuth } from '../auth/authContext'
import { XIcon } from '../components/CloseButton'
import { FileButton } from '../components/PhotoSheet'
import { useData } from '../data/dataContext'
import { AttributeIcon } from '../components/VariantThumb'
import { useImages } from '../images/imagesContext'
import { clearUrlCache } from '../images/urlCache'
import { ATTRIBUTES } from '../lib/labels'
import { downloadBackup } from '../settings/backup'
import { updateSettings, useSettings } from '../settings/settings'
import { supabase } from '../lib/supabase'
import type { Attribute } from '../progress/types'

export function SettingsPage() {
  const { session } = useAuth()
  const { data } = useData()
  const settings = useSettings()
  return (
    <section>
      <h1 className="page-title">Ustawienia</h1>

      <h2 className="section-title">Liczniki</h2>
      <p className="muted small">
        Dodatkowe liczniki na ekranach serii i odcinka, obok licznika Bakuganów. Ustawienie zapisuje się na tym
        urządzeniu.
      </p>
      <ul className="settings-list">
        <li>
          <Toggle
            label="Battle Gear"
            checked={settings.showBattleGear}
            onChange={(showBattleGear) => updateSettings({ showBattleGear })}
          />
        </li>
        <li>
          <Toggle label="Trapy" checked={settings.showTraps} onChange={(showTraps) => updateSettings({ showTraps })} />
        </li>
      </ul>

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

      <h2 className="section-title">Kopia zapasowa</h2>
      <p className="muted small">
        Plik JSON ze wszystkimi danymi: serie, odcinki, Bakugany, warianty, wystąpienia i egzemplarze. Zdjęcia zostają
        w Supabase Storage (w pliku są tylko ich ścieżki).
      </p>
      <button className="btn" onClick={() => downloadBackup(data)}>
        Pobierz kopię (JSON)
      </button>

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
          <XIcon />
        </button>
      )}
    </li>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch__track" aria-hidden />
      <span>{label}</span>
    </label>
  )
}
