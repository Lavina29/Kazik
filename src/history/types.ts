/* Історія круток: типи. Ні файлів, ні браузера — лише опис даних. */

import type { Rarity } from '../ponies/pony.js'

/** Один крут, що щось дав. Порожні крути не записуємо. */
export interface PullRecord {
  /** коли, Date.now() */
  at: number
  name: string
  rarity: Rarity
  /** true — стандартний персонаж, false — банерний */
  standart: boolean
}

/** Рядок колекції: персонаж і скільки разів він випав. */
export interface CollectionEntry {
  name: string
  rarity: Rarity
  standart: boolean
  /** 0 — ще жодного разу не випадав */
  count: number
  /** коли випав востаннє, null — ще не випадав */
  lastAt: number | null
}

export interface HistoryStats {
  total: number
  five: number
  four: number
  /** скільки різних персонажів уже зібрано */
  collected: number
}

/**
 * Сховище історії. Операції синхронні — і файл, і localStorage це дозволяють,
 * а код навколо лишається простим. Щоб перейти на сервер, додається ще один
 * адаптер із цим самим інтерфейсом.
 */
export interface HistoryStore {
  load(): PullRecord[]
  append(record: PullRecord): void
  /** Записати пачку за один раз — щоб не переписувати сховище на кожен крут. */
  appendMany(records: PullRecord[]): void
  clear(): void
}
