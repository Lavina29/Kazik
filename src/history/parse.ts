/* Читання історії з тексту: однакове для файла й для localStorage. */

import type { PullRecord } from './types.js'

const isRecord = (value: unknown): value is PullRecord => {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Partial<PullRecord>
  return typeof candidate.name === 'string'
    && (candidate.rarity === 5 || candidate.rarity === 4 || candidate.rarity === 3)
    && typeof candidate.at === 'number'
    && typeof candidate.standart === 'boolean'
}

/** Пошкоджені рядки просто пропускаємо — історія не варта падіння гри. */
export function parseRecords(text: string | null | undefined): PullRecord[] {
  if (!text) return []
  try {
    const parsed: unknown = JSON.parse(text)
    return Array.isArray(parsed) ? parsed.filter(isRecord) : []
  } catch {
    return []
  }
}

export const serializeRecords = (records: PullRecord[]): string => JSON.stringify(records, null, 2)
