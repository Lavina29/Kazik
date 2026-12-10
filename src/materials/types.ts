/* Матеріали прокачки: чим платять за ульту й пасивки поні.
   Лише опис даних — звідки вони беруться, знає drop.ts. */

import type { PonyKind, Rarity } from '../ponies/pony.js'

export interface Material {
  id: string
  name: string
  /** камінець у public/img/stones/ — свій колір на кожен клас і рідкість */
  stone: string
  /** поні якого класу це годиться */
  kind: PonyKind
  /** поні якої рідкості це годиться */
  rarity: Rarity
}

/** Скільки одиниць матеріалу дала одна крутка. */
export interface MaterialDrop {
  material: Material
  amount: number
}
