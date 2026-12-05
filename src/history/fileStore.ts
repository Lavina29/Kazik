/* Сховище історії для ноди: звичайний JSON-файл.
   Найпростіша «база», яка не тягне жодної залежності. */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { parseRecords, serializeRecords } from './parse.js'
import type { HistoryStore, PullRecord } from './types.js'

export const DEFAULT_HISTORY_FILE = 'data/pull-history.json'

export function createFileStore(file: string = DEFAULT_HISTORY_FILE): HistoryStore {
  const path = resolve(process.cwd(), file)

  const write = (records: PullRecord[]): void => {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, serializeRecords(records), 'utf8')
  }

  const read = (): PullRecord[] => {
    try {
      return parseRecords(readFileSync(path, 'utf8'))
    } catch {
      return [] // файла ще немає — історія порожня
    }
  }

  return {
    load: read,
    append(record) { write([...read(), record]) },
    appendMany(records) { if (records.length) write([...read(), ...records]) },
    clear() { write([]) },
  }
}
