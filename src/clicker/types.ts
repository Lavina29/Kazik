/* Спільні типи клікера. Тут немає ні логіки, ні DOM — лише опис даних. */

import type { PityState } from '../gacha/core.js'
import type { BoardState } from '../locations/types.js'
import type { Currency } from '../shared/currency.js'

export type { Currency } from '../shared/currency.js'

/** hoof — за клік, bakery — щосекунди. Постійні бонуси переїхали в древо навичок. */
export type UpgradeKind = 'hoof' | 'bakery'

/** bits/sparks — звичайні бусти за відповідну валюту, blast — вибухові пироги */
export type BoostGroup = 'bits' | 'sparks' | 'blast'

export interface Upgrade {
  id: string
  name: string
  desc: string
  currency: Currency
  kind: UpgradeKind
  /** скільки додає: бітсів за клік або за секунду */
  value: number
  baseCost: number
  /** у скільки разів дорожчає кожна наступна копія */
  growth: number
  /** для одноразових покупок */
  maxOwned?: number
  /** попереднє покращення в ланцюжку; null — початок ланцюжка */
  previousId: string | null
}

export interface Boost {
  id: string
  group: BoostGroup
  name: string
  /** частка приросту: 0.05 = +5% */
  bonus: number
  durationSec: number
  currency: Currency
  /** частка очікуваного виграшу, яку просимо як ціну */
  priceRatio: number
  minCost: number
}

export interface ActiveBoost {
  id: string
  /** час закінчення, Date.now() + тривалість */
  until: number
}

/** Увімкнена ульта. Пам'ятаємо поні, бо саме її ульта зараз працює. */
export interface ActiveUlt {
  /** id поні, яка ввімкнула ульту */
  pony: string
  /** час закінчення, Date.now() + тривалість */
  until: number
}

/** Що дав клік: скільки бітсів і чи був він критичним. */
export interface ClickResult {
  gained: number
  crit: boolean
}

/** Стан, який ходить між грою, сховищем і (в майбутньому) сервером. */
export interface ClickerState {
  bitsPurse: number
  sparksOfFriendship: number
  totalBitsMined: number
  sparksEverGranted: number
  fractionCarry: number
  upgradesOwned: Record<string, number>
  activeBoost: ActiveBoost | null
  /** id вибраної поні: від неї залежать класові та персональні навички */
  characterId: string
  /** куплені рівні вузлів древа навичок; вузол без запису — нуль */
  skillLevels: Record<string, number>
  /** матеріали прокачки з банера: id матеріалу -> скільки є */
  materials: Record<string, number>
  /** true — перша поні вже вибита, знижка новачка на крутки скінчилася */
  hasPulledPony: boolean
  /** накопичена енергія ульти */
  ultEnergy: number
  /** увімкнена ульта, якщо є */
  activeUlt: ActiveUlt | null
  /** Date.now(), з якого ульту можна вмикати знову (перепочинок) */
  ultReadyAt: number
  /** розстановка поні на полях локацій: id локації -> фігури */
  board: BoardState
  /** лічильники гаранта на банері; null — ще жодної крутки */
  pity: PityState | null
  /**
   * Коли цей стан записали, Date.now(). Сторінок у грі чотири, і кожна
   * тримає свою копію стану, тому треба вміти сказати, чия свіжіша:
   * інакше сторінка, що повернулась із кешу браузера, затирає зроблене
   * на іншій (див. src/clicker/save.ts).
   */
  updatedAt: number
}

export interface SparkProgress {
  /** скільки Іскор належить за весь намайнений обсяг */
  count: number
  /** скільки бітсів уже зібрано в напрямку наступної Іскри */
  remaining: number
  /** ціна однієї Іскри на поточному рівні */
  costEach: number
}

/** Чому буст зараз не купити. */
export type BoostBlockReason = 'active' | 'blast' | null

export interface DowngradeWarning {
  current: Boost
  secondsLeft: number
}
