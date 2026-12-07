/* Контракт навичок. Кожна поні заповнює його сама (див. roster.ts):
   свою ульту й свої пасивки. Древо збирається з цього опису — більше
   ніде прописувати персонажа не треба. */

import type { Currency } from '../shared/currency.js'
import type { BonusGift } from './bonuses.js'

/**
 * Чим платять за навичку: монетками 🪙, Іскрами ✨ або матеріалом прокачки.
 * `material` — це завжди «свій» матеріал поні: її клас і її рідкість
 * (який саме — підставляє древо, див. trees.ts).
 */
export type SkillCurrency = Currency | 'material'

export interface SkillCost {
  currency: SkillCurrency
  amount: number
}

/** Спільне для всіх навичок: як зветься, скільки коштує, що дає. */
export interface Skill {
  id: string
  name: string
  cost: SkillCost
  bonuses: BonusGift
  /** рядок опису понад самі числа — необов'язковий */
  note?: string
}

/** Постійна пасивка: куплена раз — діє завжди за цю поні. */
export type Passive = Skill

/** Ульта: вмикається вручну, коли шкала енергії повна, і діє N секунд. */
export interface Ultimate extends Skill {
  /** скільки енергії треба накопичити кліками */
  energyCost: number
  /** скільки секунд діє */
  durationSec: number
}

/** Те, що заповнює кожна поні: одна ульта й список пасивок. */
export interface PonySkillSet {
  ultimate: Ultimate
  passives: Passive[]
}
