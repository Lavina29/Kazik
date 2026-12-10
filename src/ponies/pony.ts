/* Поні: дані персонажа плюс його контракт навичок. Нічого не друкує
   й не знає ні про сторінку, ні про клікер — тому однаково працює
   в банері, у клікері й у тестах. Три класи поні — у kinds.ts. */

import type { PonySkillSet } from './skills.js'

export type Rarity = 5 | 4

/** Три класи поні. Клас вирішує, яка гілка древа працює (див. trees.ts). */
export type PonyKind = 'earth' | 'pegasus' | 'unicorn'

/**
 * Поні за замовчуванням: безкласова Поняшка. У ростері її немає —
 * це просто «ще нікого не обрано», тому в неї лише id та підпис.
 */
export const DEFAULT_PONY_ID = 'ponyashka'
export const DEFAULT_PONY_NAME = 'Поняшка'

export abstract class Pony {
  /** Усі створені поні. Реєстрація відбувається в конструкторі. */
  static readonly all: Pony[] = []

  /** Клас поні — задає дочірній клас. */
  abstract readonly kind: PonyKind
  /** Назва класу для інтерфейсу. */
  abstract readonly kindName: string
  /** Значок класу для інтерфейсу. */
  abstract readonly icon: string

  constructor(
    /**
     * Постійний id поні. Саме він їде в збереження, історію круток, на поле
     * локацій і у вузли древа — тому міняти його не можна ніколи. Ім'я поні
     * (name) — лише підпис: його переписують вільно, дані від цього не гинуть.
     * Старі імена, що колись лежали в збереженнях, перекладає legacy.ts.
     */
    readonly id: string,
    readonly name: string,
    readonly rarity: Rarity,
    /** true — стандартна поні (не банерна) */
    readonly standart: boolean,
    /** ульта й пасивки саме цієї поні */
    readonly skills: PonySkillSet,
  ) {
    Pony.all.push(this)
  }

  static findByRarity(rarity: Rarity): Pony[] {
    return Pony.all.filter(pony => pony.rarity === rarity)
  }
  static findStandard(list: Pony[] = Pony.all): Pony[] {
    return list.filter(pony => pony.standart === true)
  }
  static findNonStandard(list: Pony[] = Pony.all): Pony[] {
    return list.filter(pony => pony.standart === false)
  }
  static findByKind(kind: PonyKind, list: Pony[] = Pony.all): Pony[] {
    return list.filter(pony => pony.kind === kind)
  }
  /** Поні за постійним id — так клікер знаходить обрану (undefined, якщо такої немає). */
  static findById(id: string): Pony | undefined {
    return Pony.all.find(pony => pony.id === id)
  }
  /** Поні за підписом. Лише для старих даних — у новому коді шукаємо за id. */
  static findByName(name: string): Pony | undefined {
    return Pony.all.find(pony => pony.name === name)
  }
}

/** Підпис поні за id: з ростера, Поняшка або сам id, якщо такої поні вже немає. */
export function ponyNameOf(id: string): string {
  if (id === DEFAULT_PONY_ID) return DEFAULT_PONY_NAME
  return Pony.findById(id)?.name ?? id
}
