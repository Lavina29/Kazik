/* Поні: дані персонажа плюс його контракт навичок. Нічого не друкує
   й не знає ні про сторінку, ні про клікер — тому однаково працює
   в банері, у клікері й у тестах. Три класи поні — у kinds.ts. */

import type { PonySkillSet } from './skills.js'

export type Rarity = 5 | 4

/** Три класи поні. Клас вирішує, яка гілка древа працює (див. trees.ts). */
export type PonyKind = 'earth' | 'pegasus' | 'unicorn'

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
  /** Поні за іменем — так клікер знаходить обрану (undefined, якщо такої немає). */
  static findByName(name: string): Pony | undefined {
    return Pony.all.find(pony => pony.name === name)
  }
}
