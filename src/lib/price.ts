/**
 * Parses a price typed on a Polish keyboard: "49,99", "49.99", "1 200", "30 zł".
 * Returns null for an empty field, undefined when the input is not a valid price.
 */
export function parsePrice(input: string): number | null | undefined {
  const cleaned = input.replace(/zł|pln/gi, '').replace(/[\s ]/g, '').replace(',', '.')
  if (cleaned === '') return null
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return undefined
  return Number(cleaned)
}

const formatter = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' })

/** "1 234,50 zł" */
export function formatPrice(value: number): string {
  return formatter.format(value)
}

/** Value for an <input>: 49.9 → "49,90". */
export function priceToInput(value: number | null): string {
  return value === null ? '' : value.toFixed(2).replace('.', ',')
}
