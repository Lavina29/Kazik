/* Що робити з історією: записати крут, зібрати колекцію, порахувати підсумки.
   Чисті функції — працюють однаково в ноді й у браузері. */

import type { Character } from '../gacha/char.js'
import { roster } from '../gacha/roster.js'
import type { CollectionEntry, HistoryStats, HistoryStore, PullRecord } from './types.js'

/** Персонаж -> запис історії. */
export const toRecord = (char: Character, at: number = Date.now()): PullRecord => ({
  at,
  name: char.name,
  rarity: char.raryti,
  standart: char.standart,
})

/** Записати крут, якщо він щось дав. Повертає сам запис або undefined. */
export function recordPull(store: HistoryStore, char: Character | undefined): PullRecord | undefined {
  if (!char) return undefined
  const record = toRecord(char)
  store.append(record)
  return record
}

/** Те саме для серії крутів: одне звернення до сховища. */
export function recordPulls(store: HistoryStore, chars: (Character | undefined)[]): PullRecord[] {
  const records = chars.filter((char): char is Character => Boolean(char)).map(char => toRecord(char))
  store.appendMany(records)
  return records
}

/**
 * Список усіх персонажів, яких знає програма, разом із тим, скільки разів
 * кожен випав із банера. Спершу зібрані, далі — рідкість, далі — ім'я.
 */
export function buildCollection(records: PullRecord[], characters: Character[] = roster): CollectionEntry[] {
  const counts = new Map<string, { count: number; lastAt: number }>()
  for (const record of records) {
    const seen = counts.get(record.name)
    counts.set(record.name, {
      count: (seen?.count ?? 0) + 1,
      lastAt: Math.max(seen?.lastAt ?? 0, record.at),
    })
  }

  return characters
    .map(char => {
      const seen = counts.get(char.name)
      return {
        name: char.name,
        rarity: char.raryti,
        standart: char.standart,
        count: seen?.count ?? 0,
        lastAt: seen?.lastAt ?? null,
      }
    })
    .sort((a, b) =>
      Number(b.count > 0) - Number(a.count > 0)
      || b.rarity - a.rarity
      || a.name.localeCompare(b.name, 'uk'))
}

export function historyStats(records: PullRecord[], characters: Character[] = roster): HistoryStats {
  const names = new Set(records.map(record => record.name))
  return {
    total: records.length,
    five: records.filter(record => record.rarity === 5).length,
    four: records.filter(record => record.rarity === 4).length,
    collected: characters.filter(char => names.has(char.name)).length,
  }
}
