/* Локації та поле з фігурами: типи. Ні логіки, ні DOM — лише опис даних. */

import type { BonusGift } from '../ponies/bonuses.js'

/** Клітинка поля: вільна, заблокована (X) або з зарядом ⚡. */
export type CellKind = 'free' | 'blocked' | 'charge'

/** Координати клітинки: x — стовпчик, y — рядок (від лівого верхнього кута). */
export interface Cell {
  x: number
  y: number
}

/** Скільки разів фігуру повернуто за годинниковою стрілкою на 90°. */
export type Rotation = 0 | 1 | 2 | 3

/** Фігура поні — набір клітинок у власних координатах (без прив'язки до поля). */
export interface Figure {
  /** id поні з roster.ts */
  pony: string
  /** колір фігури на полі */
  color: string
  cells: readonly Cell[]
}

/** Де й як поні стоїть на полі локації. */
export interface Placement {
  /** id поні */
  pony: string
  /** лівий верхній кут рамки, що охоплює повернуту фігуру */
  x: number
  y: number
  rot: Rotation
  /** true — фігуру спершу віддзеркалено по горизонталі */
  flip: boolean
}

/** Усі розстановки: id локації -> поні, що на ній стоять. Саме це їде у збереження. */
export type BoardState = Record<string, Placement[]>

/** Особливий бафф: діє, лише коли саме ця поні стоїть саме на цій локації. */
export interface LocationPerk {
  /** id поні */
  pony: string
  bonuses: BonusGift
  /** чому ця поні тут особлива — показується під баффом */
  note: string
}

export interface LocationDef {
  id: string
  name: string
  icon: string
  /** короткий опис для списку локацій */
  blurb: string
  /** колір підсвічування поля й кнопки локації */
  accent: string
  /** фонове зображення локації — шлях від кореня сайту */
  image: string
  /** де локація стоїть на карті Еквестрії: відсотки від її ширини й висоти */
  point: { x: number; y: number }
  /**
   * Розмітка поля, рядок за рядком (усі однакової довжини):
   *   #  — вільна клітинка
   *   X  — заблокована, фігуру не поставити
   *   *  — клітинка із зарядом ⚡: накрита фігурою, додає заряд
   */
  layout: readonly string[]
  perks: readonly LocationPerk[]
}

/** Розібране поле. */
export interface Grid {
  width: number
  height: number
  /** kinds[y][x] */
  kinds: CellKind[][]
}

/** Чому фігуру не вдалося поставити. */
export type PlaceError =
  | 'unknown-location'
  | 'unknown-pony'
  | 'active-pony'
  | 'out-of-bounds'
  | 'blocked'
  | 'overlap'

export type PlaceResult =
  | { ok: true; board: BoardState }
  | { ok: false; reason: PlaceError }
