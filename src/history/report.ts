/* Показ історії та колекції в консолі. */

import type { CollectionEntry, HistoryStats } from './types.js'

const stars = (rarity: number): string => '★'.repeat(rarity)

/** Один рядок колекції: «★★★★★ Fallenstar (банерний) — 2×». */
export const formatEntry = (entry: CollectionEntry): string => {
  const kind = entry.standart ? 'стандартний' : 'банерний'
  const got = entry.count > 0 ? `${entry.count}×` : 'ще не випадав'
  return `${stars(entry.rarity)} ${entry.name} (${kind}) — ${got}`
}

export function formatCollection(entries: CollectionEntry[], stats: HistoryStats): string {
  const lines = [
    `Колекція: ${stats.collected}/${entries.length} персонажів`,
    ...entries.map(entry => '  ' + formatEntry(entry)),
    `Усього в історії: ${stats.total} крутів (5★ — ${stats.five}, 4★ — ${stats.four}, 3★ — ${stats.three})`,
  ]
  return lines.join('\n')
}
