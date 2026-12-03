import { useState } from 'react'
import { BakuganPicker } from '../../components/BakuganPicker'
import { BottomSheet } from '../../components/BottomSheet'
import { draftToFields, emptyDraft } from '../../components/ownedDraft'
import { OwnedFields } from '../../components/OwnedFields'
import { AttributeTag } from '../../components/VariantThumb'
import { useData, type BakuganRef } from '../../data/dataContext'
import { attributeInfo } from '../../lib/labels'
import type { Attribute } from '../../progress/types'
import { CloseButton } from '../../components/CloseButton'

interface Choice {
  bakugan: BakuganRef
  attribute: Attribute
  name: string
}

/** "+" in the collection: pick Bakugan → attribute → details → add. */
export function AddOwnedSheet({ onClose }: { onClose: () => void }) {
  const { addOwnedItemFor, notify } = useData()
  const [choice, setChoice] = useState<Choice | null>(null)
  const [draft, setDraft] = useState(emptyDraft)
  const fields = draftToFields(draft)

  function add() {
    if (!choice || !fields) return
    addOwnedItemFor({ bakugan: choice.bakugan, attribute: choice.attribute, fields })
    notify(`Dodano do kolekcji: ${choice.name} ${attributeInfo(choice.attribute).label}`)
    onClose()
  }

  return (
    <BottomSheet title="Dodaj egzemplarz" onClose={onClose}>
      {!choice ? (
        <BakuganPicker
          placeholder="Wyszukaj Bakugana…"
          onPick={(bakugan, attribute, name) => setChoice({ bakugan, attribute, name })}
        />
      ) : (
        <>
          <div className="add-box__selected">
            <span className="add-box__name">
              {choice.name} <AttributeTag attribute={choice.attribute} />
            </span>
            <CloseButton onClick={() => setChoice(null)} label="Zmień Bakugana" />
          </div>
          <OwnedFields draft={draft} onChange={setDraft} />
          <div className="sheet__actions">
            <button className="btn btn--primary" disabled={!fields} onClick={add}>
              Dodaj do kolekcji
            </button>
          </div>
        </>
      )}
    </BottomSheet>
  )
}
