import { describe, expect, it } from 'vitest'
import { parseBrawlText } from './parseBrawlText'

// Excerpt of a real Bakugan wiki episode page (Battle Brawlers ep. 1),
// including ad blocks from other wikis that end up in a copy-paste.
const EPISODE_1 = `Featured Brawls
Battle at the Park
Dan Kuso VS Shuji
Shuji throws out Subterra Mantris onto his own Gate Card. (Power: 270 Gs).
Dan throws out Pyrus Serpenoid against Mantris. (Serpenoid: 320 Gs - Mantris: 270 Gs).
Shuji opens his Gate Card (Subterra Normal: +150 Gs). (Serpenoid: 320 Gs - Mantris: 420 Gs).

The Huntsman Path - Administrator
The Huntsman Path - Administrator is a Quest in Escape from Tarkov.
Escape from Tarkov Wiki
Shuji throws out Subterra Terrorclaw onto Dan's Gate Card. (Power: 290 Gs).
Dan throws out Pyrus Falconeer against Terrorclaw. (Falconeer: 300 Gs - Terrorclaw: 290 Gs).
Dan opens his Gate Card (Pyrus Normal: + 30 Gs).
Shuji throws out Subterra Saurus onto his newly set Gate Card. (Power: 290 Gs)
Dan throws out Pyrus Saurus against Subterra Saurus. (Pyrus Saurus: 280 Gs - Subterra Saurus: 290 Gs).
Subterra Saurus gets wiped out by Pyrus Saurus's shoulder ramming attack and returns to Shuji in ball form.
Shuji throws out Subterra Mantris his newly set Gate Card. (Power: 270 Gs)
Shuji throws out Darkus Juggernoid onto his own Gate Card. (Power: 320 Gs)
Shuji throws out Darkus Stinglash against Saurus. (Saurus: 280 Gs - Stinglash: 330 Gs)
[* This round happens off-screen. But Dan must have defeated Shuji's Darkus Juggernoid in some way. *]
A Pyrus Dragonoid (Power: 340 Gs) and a Darkus Fear Ripper (Power: 320 Gs) suddenly appears on the battlefield.
Comfort
NOTE: This article is not fully updated to match the Valheim 1.0 Deep North release.
Valheim Wiki`

describe('parseBrawlText', () => {
  it('wykrywa wszystkie warianty z przykładowego odcinka, bez duplikatów, w kolejności wystąpienia', () => {
    expect(parseBrawlText(EPISODE_1)).toEqual([
      { name: 'Mantris', attribute: 'subterra' },
      { name: 'Serpenoid', attribute: 'pyrus' },
      { name: 'Terrorclaw', attribute: 'subterra' },
      { name: 'Falconeer', attribute: 'pyrus' },
      { name: 'Saurus', attribute: 'subterra' },
      { name: 'Saurus', attribute: 'pyrus' },
      { name: 'Juggernoid', attribute: 'darkus' },
      { name: 'Stinglash', attribute: 'darkus' },
      { name: 'Dragonoid', attribute: 'pyrus' },
      { name: 'Fear Ripper', attribute: 'darkus' },
    ])
  })

  it('pomija karty bram i ogólne frazy', () => {
    expect(parseBrawlText('Opens Pyrus Normal: +30. A Haos Gate Card. Two Darkus Bakugan.')).toEqual([])
  })

  it('obsługuje dzierżawczy apostrof prosty i typograficzny', () => {
    expect(parseBrawlText("Haos Tigrerra's claw and Ventus Skyress’s wind")).toEqual([
      { name: 'Tigrerra', attribute: 'haos' },
      { name: 'Skyress', attribute: 'ventus' },
    ])
  })

  it('nazwy wielowyrazowe, ale nie przez koniec linii', () => {
    expect(parseBrawlText('Pyrus Delta Dragonoid attacks.\nAquos Preyas\nDan wins')).toEqual([
      { name: 'Delta Dragonoid', attribute: 'pyrus' },
      { name: 'Preyas', attribute: 'aquos' },
    ])
  })

  it('powtórzenia tego samego wariantu liczą się raz', () => {
    expect(parseBrawlText('Darkus Fear Ripper vs Pyrus Dragonoid. Darkus Fear Ripper wins.')).toEqual([
      { name: 'Fear Ripper', attribute: 'darkus' },
      { name: 'Dragonoid', attribute: 'pyrus' },
    ])
  })

  it('wyraz małą literą kończy nazwę', () => {
    expect(parseBrawlText('Darkus Fear ripper')).toEqual([{ name: 'Fear', attribute: 'darkus' }])
  })

  it('pusty tekst', () => {
    expect(parseBrawlText('')).toEqual([])
  })
})
