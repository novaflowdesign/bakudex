import { describe, expect, it } from 'vitest'
import { backupJson } from './backup'

describe('backupJson', () => {
  it('nazwa pliku z datą i wszystkie tabele w środku', () => {
    const data = { series: [], episodes: [], bakugans: [], variants: [], appearances: [], ownedItems: [] }
    const { fileName, json } = backupJson(data, new Date('2026-12-01T10:00:00Z'))
    expect(fileName).toBe('bakudex-backup-2026-12-01.json')
    expect(Object.keys(JSON.parse(json))).toEqual([
      'app',
      'version',
      'exported_at',
      'series',
      'episodes',
      'bakugans',
      'variants',
      'appearances',
      'ownedItems',
    ])
  })
})
