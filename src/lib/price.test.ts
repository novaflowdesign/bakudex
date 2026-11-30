import { describe, expect, it } from 'vitest'
import { parsePrice, priceToInput } from './price'

describe('parsePrice', () => {
  it('akceptuje przecinek, kropkę, spacje i "zł"', () => {
    expect(parsePrice('49,99')).toBe(49.99)
    expect(parsePrice('49.99')).toBe(49.99)
    expect(parsePrice('1 200')).toBe(1200)
    expect(parsePrice(' 30 zł ')).toBe(30)
    expect(parsePrice('15,5')).toBe(15.5)
  })

  it('puste pole to brak ceny', () => {
    expect(parsePrice('')).toBeNull()
    expect(parsePrice('   ')).toBeNull()
  })

  it('odrzuca niepoprawne wartości', () => {
    expect(parsePrice('abc')).toBeUndefined()
    expect(parsePrice('-5')).toBeUndefined()
    expect(parsePrice('1,999')).toBeUndefined()
    expect(parsePrice('1,2,3')).toBeUndefined()
  })
})

describe('priceToInput', () => {
  it('formatuje do pola tekstowego', () => {
    expect(priceToInput(null)).toBe('')
    expect(priceToInput(49.9)).toBe('49,90')
  })
})
