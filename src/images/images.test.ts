import { describe, expect, it } from 'vitest'
import { extensionFor, fullPath, imageFiles, latestAttributeIcons, newImagePath } from './paths'
import { fitWithin } from './resize'
import { freshEntries, isFresh, parseCache, REFRESH_MARGIN_MS, serializeCache, type UrlCache } from './urlCache'

describe('ścieżki zdjęć', () => {
  it('nowa ścieżka zaczyna się od id użytkownika (wymóg polityk Storage)', () => {
    expect(newImagePath('u1', 'variants', 'webp')).toMatch(/^u1\/variants\/[0-9a-f-]{36}\.webp$/)
    expect(newImagePath('u1', 'attributes', 'png', 'pyrus')).toMatch(/^u1\/attributes\/pyrus-[0-9a-f-]{36}\.png$/)
  })

  it('duża wersja to ta sama nazwa z _full', () => {
    expect(fullPath('u1/owned/abc.webp')).toBe('u1/owned/abc_full.webp')
    expect(imageFiles('u1/owned/abc.png')).toEqual(['u1/owned/abc.png', 'u1/owned/abc_full.png'])
    expect(imageFiles(null)).toEqual([])
  })

  it('rozszerzenie z typu MIME', () => {
    expect(extensionFor('image/webp')).toBe('webp')
    expect(extensionFor('image/jpeg')).toBe('jpg')
    expect(extensionFor('image/png')).toBe('png')
  })

  it('ikonki atrybutów: najnowszy plik na atrybut, starsze do usunięcia, obce pominięte', () => {
    const { icons, stale } = latestAttributeIcons('u1/attributes', [
      { name: 'pyrus-a.webp', created_at: '2026-01-01T00:00:00Z' },
      { name: 'pyrus-b.webp', created_at: '2026-02-01T00:00:00Z' },
      { name: 'haos-c.webp', created_at: '2026-01-05T00:00:00Z' },
      { name: 'normal-d.webp', created_at: '2026-01-05T00:00:00Z' },
      { name: '.emptyFolderPlaceholder', created_at: null },
    ])
    expect(icons).toEqual({ pyrus: 'u1/attributes/pyrus-b.webp', haos: 'u1/attributes/haos-c.webp' })
    expect(stale).toEqual(['u1/attributes/pyrus-a.webp'])
  })
})

describe('fitWithin', () => {
  it('zmniejsza tak, by dłuższy bok = max, z zachowaniem proporcji', () => {
    expect(fitWithin(2000, 1000, 256)).toEqual({ width: 256, height: 128 })
    expect(fitWithin(600, 1200, 256)).toEqual({ width: 128, height: 256 })
  })

  it('nie powiększa małych obrazków', () => {
    expect(fitWithin(100, 80, 256)).toEqual({ width: 100, height: 80 })
  })

  it('bardzo wąski obrazek ma co najmniej 1 px', () => {
    expect(fitWithin(5000, 1, 256)).toEqual({ width: 256, height: 1 })
  })
})

describe('cache podpisanych linków', () => {
  const now = 1_000_000_000_000
  const cache: UrlCache = new Map([
    ['a', { url: 'https://x/a', expiresAt: now + REFRESH_MARGIN_MS + 1 }],
    ['b', { url: 'https://x/b', expiresAt: now + REFRESH_MARGIN_MS - 1 }],
    ['c', { url: 'https://x/c', expiresAt: now - 1 }],
  ])

  it('link jest świeży, dopóki do wygaśnięcia zostało więcej niż margines', () => {
    expect(isFresh(cache.get('a'), now)).toBe(true)
    expect(isFresh(cache.get('b'), now)).toBe(false)
    expect(isFresh(undefined, now)).toBe(false)
  })

  it('freshEntries zostawia tylko świeże', () => {
    expect([...freshEntries(cache, now).keys()]).toEqual(['a'])
  })

  it('zapis i odczyt; uszkodzone dane = pusty cache', () => {
    expect(parseCache(serializeCache(cache))).toEqual(cache)
    expect(parseCache('{zepsute')).toEqual(new Map())
    expect(parseCache(null)).toEqual(new Map())
    expect(parseCache('{"a":{"url":1}}')).toEqual(new Map())
  })
})
