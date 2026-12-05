/* Сховище історії для сторінок: localStorage.
   Той самий інтерфейс, що й у файлового, — код навколо не змінюється. */

import { parseRecords, serializeRecords } from './parse.js'
import type { HistoryStore, PullRecord } from './types.js'

export const HISTORY_KEY = 'ponyPullHistory_v1'

export function createWebStore(key: string = HISTORY_KEY): HistoryStore {
  const write = (records: PullRecord[]): void => {
    try {
      localStorage.setItem(key, serializeRecords(records))
    } catch {
      // приватний режим або переповнене сховище — грати це не заважає
    }
  }

  const read = (): PullRecord[] => {
    try {
      return parseRecords(localStorage.getItem(key))
    } catch {
      return []
    }
  }

  return {
    load: read,
    append(record) { write([...read(), record]) },
    appendMany(records) { if (records.length) write([...read(), ...records]) },
    clear() { write([]) },
  }
}
