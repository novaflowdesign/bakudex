import type { Attribute, BakuganType } from '../progress/types'

export interface AttributeInfo {
  id: Attribute
  label: string
  /** Background colour */
  color: string
  /** Text colour readable on `color` */
  ink: string
}

export const ATTRIBUTES: readonly AttributeInfo[] = [
  { id: 'pyrus', label: 'Pyrus', color: '#e5484d', ink: '#fff' },
  { id: 'aquos', label: 'Aquos', color: '#3e8ef7', ink: '#fff' },
  { id: 'subterra', label: 'Subterra', color: '#c27c3e', ink: '#fff' },
  { id: 'haos', label: 'Haos', color: '#c7ccd1', ink: '#1a1a1a' },
  { id: 'darkus', label: 'Darkus', color: '#8e4ec6', ink: '#fff' },
  { id: 'ventus', label: 'Ventus', color: '#30a46c', ink: '#fff' },
]

const byId = new Map(ATTRIBUTES.map((a) => [a.id, a]))
export const attributeInfo = (id: Attribute): AttributeInfo => byId.get(id)!

export const TYPE_LABELS: Record<BakuganType, string> = {
  bakugan: 'Bakugan',
  battle_gear: 'Battle Gear',
  trap: 'Trap',
}

export const TYPE_SECTION_LABELS: Record<BakuganType, string> = {
  bakugan: 'Bakugany',
  battle_gear: 'Battle Gear',
  trap: 'Trapy',
}

export const episodeLabel = (number: number, title: string | null) => title || `Odcinek ${number}`

export const BAKUGAN_STATUS_LABELS = {
  active: 'Aktywny',
  not_released: 'Nie wydano',
  curiosity: 'Ciekawostka',
} as const

export const VARIANT_STATUS_LABELS = {
  to_collect: 'Do zdobycia',
  not_released: 'Nie wydano',
  curiosity: 'Ciekawostka',
} as const
