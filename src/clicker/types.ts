/* Спільні типи клікера. Тут немає ні логіки, ні DOM — лише опис даних. */

export type Currency = 'bits' | 'sparks'

/** hoof — за клік, bakery — щосекунди, harmony — постійний бонус (частка) */
export type UpgradeKind = 'hoof' | 'bakery' | 'harmony'

/** bits/sparks — звичайні бусти за відповідну валюту, blast — вибухові пироги */
export type BoostGroup = 'bits' | 'sparks' | 'blast'

export interface Upgrade {
  id: string
  name: string
  desc: string
  currency: Currency
  kind: UpgradeKind
  /** скільки додає: бітсів за клік / за секунду, або частка бонусу для harmony */
  value: number
  baseCost: number
  /** у скільки разів дорожчає кожна наступна копія */
  growth: number
  /** для одноразових покупок (Елементи Гармонії) */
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

/** Стан, який ходить між грою, сховищем і (в майбутньому) сервером. */
export interface ClickerState {
  bitsPurse: number
  sparksOfFriendship: number
  totalBitsMined: number
  sparksEverGranted: number
  fractionCarry: number
  upgradesOwned: Record<string, number>
  activeBoost: ActiveBoost | null
  /** вибраний персонаж; поки впливає лише на підпис */
  characterName: string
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
