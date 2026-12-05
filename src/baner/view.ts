/* Показ вікна банера: усе, що пише в DOM. Нічого не вирішує про ґачу. */

import type { Character, Rarity } from '../gacha/char.js'
import type { Pull } from '../gacha/core.js'
import { formatPull } from '../gacha/report.js'
import { el } from '../shared/dom.js'

/** Клас результату за рідкістю — кольори лежать у styles/baner.css */
const RARITY_CLASS: Record<Rarity, string> = {
  5: 'is-five',
  4: 'is-four',
}

export interface BanerView {
  /** Показати, що випало за останній крут. */
  showResult(char: Character | undefined): void
  /** Показати лічильники гаранта. */
  showPity(baner: Pull): void
  close(): void
}

export function createBanerView(): BanerView {
  const card = el('banerCard')
  const output = el('output')
  const status = el('status')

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

    close() {
      card.hidden = true
    },
  }
}
