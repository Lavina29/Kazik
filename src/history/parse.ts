/* Читання історії з тексту: однакове для файла й для localStorage. */

import { pullIdOf } from '../ponies/legacy.js'
import type { PullRarity, PullRecord } from './types.js'

interface RawRecord {
  at: number
  rarity: PullRarity
  standart: boolean
  /** нові записи */
  id?: unknown
  /** записи до появи постійних id — там лежав підпис */
  name?: unknown
}

const isRecord = (value: unknown): value is RawRecord => {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as RawRecord
  return (typeof candidate.id === 'string' || typeof candidate.name === 'string')
    && (candidate.rarity === 5 || candidate.rarity === 4 || candidate.rarity === 3)
    && typeof candidate.at === 'number'
    && typeof candidate.standart === 'boolean'
}

/**
 * Старий запис зберігав підпис («Artem»), новий — постійний id («honey»).
 * Читаємо обидва: підпис перекладається на id один раз, під час читання.
 */
const toRecord = (raw: RawRecord): PullRecord => ({
  at: raw.at,
  id: pullIdOf(typeof raw.id === 'string' ? raw.id : String(raw.name), raw.rarity),
  rarity: raw.rarity,
  standart: raw.standart,
})

/** Пошкоджені рядки просто пропускаємо — історія не варта падіння гри. */
export function parseRecords(text: string | null | undefined): PullRecord[] {
  if (!text) return []
  try {
    const parsed: unknown = JSON.parse(text)
    return Array.isArray(parsed) ? parsed.filter(isRecord).map(toRecord) : []
  } catch {
    return []
  }
}

export const serializeRecords = (records: PullRecord[]): string => JSON.stringify(records, null, 2)
