/* Показ вікна банера: усе, що пише в DOM. Нічого не вирішує про ґачу. */

import type { Character, Rarity } from '../gacha/char.js'
import type { Pull } from '../gacha/core.js'
import { formatPull } from '../gacha/report.js'
import type { CollectionEntry, HistoryStats } from '../history/types.js'
import { el } from '../shared/dom.js'

/** Клас за рідкістю — кольори лежать у styles/baner.css */
const RARITY_CLASS: Record<Rarity, string> = {
  5: 'is-five',
  4: 'is-four',
}

export interface BanerView {
  /** Показати, що випало за останній крут. */
  showResult(char: Character | undefined): void
  /** Показати лічильники гаранта. */
  showPity(baner: Pull): void
  /** Показати, кого вже зібрано. */
  showCollection(entries: CollectionEntry[], stats: HistoryStats): void
  close(): void
}

export function createBanerView(): BanerView {
  const card = el('banerCard')
  const output = el('output')
  const status = el('status')
  const collectionList = el('collectionList')
  const collectionCount = el('collectionCount')
  const historyStats = el('historyStats')

  return {
    showResult(char) {
      output.className = char ? 'result ' + RARITY_CLASS[char.raryti] : 'result'
      output.textContent = formatPull(char)
    },

    showPity(baner) {
      const parts = [
        `Круток без 5★: ${baner.pulls}/${baner.hard_pity_5}`,
        `без 4★: ${baner.pulls_4}/${baner.hard_pity_4}`,
      ]
      if (baner.garant) parts.push('гарант банерного 5★')
      if (baner.garant_4) parts.push('гарант банерного 4★')
      status.textContent = parts.join(' · ')
    },

    showCollection(entries, stats) {
      collectionCount.textContent = `${stats.collected}/${entries.length}`
      collectionList.replaceChildren(...entries.map(renderEntry))
      historyStats.textContent = stats.total > 0
        ? `Усього ${stats.total} круток в історії: 5★ — ${stats.five}, 4★ — ${stats.four}`
        : 'Історія порожня — покрутіть банер.'
    },

    close() {
      card.hidden = true
    },
  }
}

function renderEntry(entry: CollectionEntry): HTMLLIElement {
  const item = document.createElement('li')
  item.className = [RARITY_CLASS[entry.rarity], entry.count === 0 ? 'is-missing' : '']
    .filter(Boolean).join(' ')
  item.title = entry.standart ? 'стандартний' : 'банерний'

  const name = document.createElement('span')
  name.className = 'char-name'
  name.textContent = entry.name

  const count = document.createElement('span')
  count.className = 'char-count'
  count.textContent = entry.count > 0 ? entry.count + '×' : '—'

  item.append(name, count)
  return item
}
