/* Що дає крутка, яка не дала поні: 3★ — це матеріал прокачки.
   Клас матеріалу випадковий, рідкість — за шансом нижче. */

import { materialCatalog } from './catalog.js'
import type { MaterialDrop } from './types.js'

/** Шанс рідкісного (5★) матеріалу замість звичайного (4★). */
export const RARE_MATERIAL_CHANCE = 0.25
/** Скільки одиниць дає одна крутка. Рідкісного — менше. */
export const COMMON_MATERIAL_AMOUNT = 12
export const RARE_MATERIAL_AMOUNT = 6

/** Випадкове ціле в межах [min, max] — такий самий, як у Pull. */
export type RandomRange = (min: number, max: number) => number

export function rollMaterial(random: RandomRange): MaterialDrop {
  const rare = random(1, 100) <= RARE_MATERIAL_CHANCE * 100
  const pool = materialCatalog.filter(material => material.rarity === (rare ? 5 : 4))

  return {
    material: pool[random(0, pool.length - 1)],
    amount: rare ? RARE_MATERIAL_AMOUNT : COMMON_MATERIAL_AMOUNT,
  }
}
