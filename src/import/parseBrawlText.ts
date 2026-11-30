import type { Attribute } from '../progress/types'

export interface DetectedVariant {
  /** Name as written in the text (possessive "'s" stripped). */
  name: string
  attribute: Attribute
}

const ATTRIBUTE_WORDS: Record<string, Attribute> = {
  Pyrus: 'pyrus',
  Aquos: 'aquos',
  Subterra: 'subterra',
  Haos: 'haos',
  Darkus: 'darkus',
  Ventus: 'ventus',
}

// Capitalised words that follow an attribute but are not Bakugan names,
// e.g. Gate Cards ("Pyrus Normal: +30 Gs") or generic phrases ("Pyrus Bakugan").
const NOT_A_NAME = new Set([
  'Normal',
  'Gate',
  'Card',
  'Cards',
  'Reactor',
  'Bakugan',
  'Brawler',
  'Brawlers',
  'Ability',
  'Abilities',
  'Attribute',
  'Attributes',
  'Energy',
  'Power',
  'Field',
  'Character',
  'Exchange',
])

const MAX_NAME_WORDS = 3

// "<Attribute> <Name...>" where name = 1..3 capitalised words on the same line
// (spaces only, so a name never spans a line break). A trailing possessive
// ("Saurus's", "Saurus’s") is matched and dropped.
const WORD = String.raw`[A-Z][A-Za-z0-9-]*`
const PATTERN = new RegExp(
  String.raw`\b(${Object.keys(ATTRIBUTE_WORDS).join('|')})[  ]+(${WORD}(?:[  ]+${WORD})*)(?:['’]s)?\b`,
  'g',
)

/**
 * Finds "attribute + Bakugan name" pairs in a pasted episode / brawl description
 * (Bakugan wiki style). Unique per (name, attribute), in order of first appearance.
 * Not perfect by design: the UI always shows the result for confirmation.
 */
export function parseBrawlText(text: string): DetectedVariant[] {
  const found = new Map<string, DetectedVariant>()

  for (const match of text.matchAll(PATTERN)) {
    const attribute = ATTRIBUTE_WORDS[match[1]]
    const words: string[] = []
    for (const word of match[2].split(/[  ]+/)) {
      if (NOT_A_NAME.has(word) || words.length === MAX_NAME_WORDS) break
      words.push(word)
    }
    if (words.length === 0) continue

    const name = words.join(' ')
    const key = `${name.toLowerCase()}|${attribute}`
    if (!found.has(key)) found.set(key, { name, attribute })
  }

  return [...found.values()]
}
