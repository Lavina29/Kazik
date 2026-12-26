/* Що робити з повторною поні.

   Раніше друга така сама поні не давала нічого — і це було найбільше
   розчарування банера. Тепер повторка перетворюється на «свій» матеріал
   тієї ж поні: той, яким качають саме її ульту й пасивки.

   Числа взяті з її ж древа: ульта коштує 6 матеріалу, пасивки — 3 і 12,
   тобто вся особиста гілка це 21. Повторена 5★ дає рівно на ульту;
   4★ дає менше, бо випадає значно частіше. */

import type { PullOutcome } from './drop.js'
import { materialFor } from '../materials/catalog.js'
import type { Material } from '../materials/types.js'
import type { Pony, Rarity } from '../ponies/pony.js'

/** Скільки «свого» матеріалу дає повторна поні кожної рідкості. */
export const DUPLICATE_AMOUNT: Record<Rarity, number> = {
  5: 6,
  4: 4,
}

/** Камінці замість повторної поні. */
export interface DuplicateGift {
  material: Material
  amount: number
}

/** Що дати за повторну поні. */
export function duplicateGift(pony: Pony): DuplicateGift {
  return {
    material: materialFor(pony.kind, pony.rarity),
    amount: DUPLICATE_AMOUNT[pony.rarity],
  }
}

/** Крутка очима сторінки: що випало і чи була то повторка. */
export interface PullResult {
  outcome: PullOutcome
  /** Поні вже була — замість неї дали камінці. */
  dupe?: DuplicateGift
}
