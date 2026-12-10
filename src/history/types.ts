/* Історія круток: типи. Ні файлів, ні браузера — лише опис даних. */

import type { Rarity } from '../ponies/pony.js'

/**
 * Рідкість запису історії: поні (5★/4★) або матеріал прокачки (3★).
 * Саме 3★ і відрізняє матеріал від поні — окремого поля для цього не треба.
 */
export type PullRarity = Rarity | 3

/** Один крут. Записуємо кожен — як вішлист у ґача-іграх. */
export interface PullRecord {
  /** коли, Date.now() */
  at: number
  /**
   * Постійний id поні (Pony.id) або матеріалу (Material.id) — не підпис.
   * Через нього перейменування складу не рве історію: старі записи
   * перекладає src/ponies/legacy.ts під час читання.
   */
  id: string
  rarity: PullRarity
  /** true — стандартний персонаж; для матеріалів завжди false */
  standart: boolean
}

/** Рядок колекції: персонаж і скільки разів він випав. */
export interface CollectionEntry {
  /** постійний id поні */
  id: string
  /** теперішній підпис — лише щоб показати */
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
  /** скільки круток дали матеріал прокачки */
  three: number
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
