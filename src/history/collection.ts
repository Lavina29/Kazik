/* Що робити з історією: записати крут, зібрати колекцію, порахувати підсумки.
   Чисті функції — працюють однаково в ноді й у браузері. */

import type { PullOutcome } from '../gacha/drop.js'
import type { Material } from '../materials/types.js'
import type { Pony } from '../ponies/pony.js'
import { roster } from '../ponies/roster.js'
import type { CollectionEntry, HistoryStats, HistoryStore, PullRecord } from './types.js'

/** Поні -> запис історії. */
export const ponyRecord = (pony: Pony, at: number = Date.now()): PullRecord => ({
  at,
  name: pony.name,
  rarity: pony.rarity,
  standart: pony.standart,
})

/**
 * Матеріал -> запис історії. Скільки одиниць дала крутка, тут не пишемо:
 * кількість живе в інвентарі (ClickerState.materials), а історія відповідає
 * на питання «що випало», а не «скільки всього маю».
 */
export const materialRecord = (material: Material, at: number = Date.now()): PullRecord => ({
  at,
  name: material.name,
  rarity: 3,
  standart: false,
})

/** Будь-який результат крутки -> запис історії. */
export const toRecord = (outcome: PullOutcome, at: number = Date.now()): PullRecord =>
  outcome.kind === 'pony' ? ponyRecord(outcome.pony, at) : materialRecord(outcome.material, at)

/** Записати крут. Повертає сам запис — його ж відправляємо в хмару. */
export function recordPull(store: HistoryStore, outcome: PullOutcome): PullRecord {
  const record = toRecord(outcome)
  store.append(record)
  return record
}

/** Те саме для серії крутів: одне звернення до сховища. */
export function recordPulls(store: HistoryStore, outcomes: PullOutcome[]): PullRecord[] {
  const records = outcomes.map(outcome => toRecord(outcome))
  store.appendMany(records)
  return records
}

/**
 * Список усіх персонажів, яких знає програма, разом із тим, скільки разів
 * кожен випав із банера. Спершу зібрані, далі — рідкість, далі — ім'я.
 */
export function buildCollection(records: PullRecord[], characters: Pony[] = roster): CollectionEntry[] {
  const counts = new Map<string, { count: number; lastAt: number }>()
  for (const record of records) {
    if (record.rarity === 3) continue // матеріали прокачки — не частина колекції поні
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
        rarity: char.rarity,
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

export function historyStats(records: PullRecord[], characters: Pony[] = roster): HistoryStats {
  // Матеріали в колекцію поні не йдуть, навіть якщо назви колись збіглися.
  const ponyNames = new Set(records.filter(record => record.rarity !== 3).map(record => record.name))
  return {
    total: records.length,
    five: records.filter(record => record.rarity === 5).length,
    four: records.filter(record => record.rarity === 4).length,
    three: records.filter(record => record.rarity === 3).length,
    collected: characters.filter(char => ponyNames.has(char.name)).length,
  }
}
