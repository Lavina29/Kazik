/* ====================================================================
   Правила гри. Цей файл не знає ні про сторінку, ні про localStorage:
   лише числа, покупки й стан. Через це його можна запускати в тестах
   і (за потреби) на сервері.

   Зв'язок із зовнішнім світом:
     game.serialize()        -> об'єкт стану для збереження/відправки
     game.loadState(obj)     -> завантажити стан
     options.onStateChange   -> викликається після змін

   Увага: час дії бустів рахується через Date.now(); при реальному
   запуску сервер має перевіряти покупки та таймери сам.
   ==================================================================== */

import { ASSUMED_CLICKS_PER_SECOND, DEFAULT_CHARACTER, DOWNGRADE_WARNING_TIME_SHARE, SPARKS_PER_TIER, UNLOCK_PREVIOUS_COUNT } from '../config.js'
import { ponyBoostCatalog } from '../data/boosts.js'
import { ponyUpgradeCatalog } from '../data/upgrades.js'
import { computeSparkProgress, sparkCostOfTier } from './sparks.js'
import type { ActiveBoost, Boost, BoostBlockReason, ClickerState, Currency, DowngradeWarning, SparkProgress, Upgrade, UpgradeKind } from '../types.js'

export interface PonyClickerOptions {
  onStateChange?: (state: ClickerState) => void
}

export class PonyClicker {
  private readonly onStateChange: (state: ClickerState) => void

  /** поточні бітси (ціле число) */
  bitsPurse = 0
  /** поточні Іскри Дружби */
  sparksOfFriendship = 0
  /** усього здобуто бітсів */
  totalBitsMined = 0
  /** скільки Іскор уже видано */
  sparksEverGranted = 0
  /** дрібна частина бонусів, що переходить на наступні надходження */
  fractionCarry = 0
  upgradesOwned: Record<string, number> = {}
  /** одночасно діє лише один буст */
  activeBoost: ActiveBoost | null = null
  /** вибраний персонаж; поки що це лише підпис над кнопкою */
  characterName: string = DEFAULT_CHARACTER
  /**
   * Множник бітсів від активного івенту (1 — звичайний режим).
   * Ставиться ззовні (див. src/clicker/main.ts): гра не знає про івенти,
   * знає лише число. У збереження не йде — режим зберігається окремо.
   */
  eventMultiplier = 1

  constructor(options: PonyClickerOptions = {}) {
    this.onStateChange = options.onStateChange ?? (() => {})
    ponyUpgradeCatalog.forEach(upgrade => { this.upgradesOwned[upgrade.id] = 0 })
  }

  findUpgrade(id: string | null): Upgrade | undefined {
    return ponyUpgradeCatalog.find(upgrade => upgrade.id === id)
  }
  findBoost(id: string | null): Boost | undefined {
    return ponyBoostCatalog.find(boost => boost.id === id)
  }

  // ---------- Базові значення ----------
  sumOwned(kind: UpgradeKind): number {
    return ponyUpgradeCatalog
      .filter(upgrade => upgrade.kind === kind)
      .reduce((sum, upgrade) => sum + upgrade.value * this.upgradesOwned[upgrade.id], 0)
  }
  get baseBitsPerHoof(): number { return 1 + this.sumOwned('hoof') }
  get baseBitsPerSecond(): number { return this.sumOwned('bakery') }
  get harmonyBonus(): number { return Math.round(this.sumOwned('harmony') * 10000) / 10000 }

  // ---------- Іскри ----------
  get sparkInfo(): SparkProgress { return computeSparkProgress(this.totalBitsMined) }
  get currentSparkCost(): number { return sparkCostOfTier(Math.floor(this.sparksEverGranted / SPARKS_PER_TIER)) }

  // ---------- Бусти ----------
  getActiveBoost(at: number = Date.now()): Boost | null {
    if (!this.activeBoost || this.activeBoost.until <= at) return null
    return this.findBoost(this.activeBoost.id) ?? null
  }
  boostBonus(at: number = Date.now()): number {
    return this.getActiveBoost(at)?.bonus ?? 0
  }
  boostSecondsLeft(at: number = Date.now()): number {
    if (!this.activeBoost || !this.getActiveBoost(at)) return 0
    return Math.max(0, Math.ceil((this.activeBoost.until - at) / 1000))
  }
  isBlastActive(at: number = Date.now()): boolean {
    return this.getActiveBoost(at)?.group === 'blast'
  }

  /**
   * Ціна бусту: оцінюємо дохід БЕЗ активного бусту, рахуємо очікуваний виграш
   * бусту й беремо його частку. За Іскри — виграш переводиться в Іскри за
   * поточною ціною Іскри.
   */
  boostPrice(boost: Boost): number {
    const hoofIncome = this.baseBitsPerHoof * (1 + this.harmonyBonus) * ASSUMED_CLICKS_PER_SECOND
    const bakeryIncome = this.baseBitsPerSecond * (1 + this.harmonyBonus)
    const expectedGainBits = (hoofIncome + bakeryIncome) * boost.durationSec * boost.bonus
    const raw = boost.currency === 'sparks'
      ? expectedGainBits / this.currentSparkCost * boost.priceRatio
      : expectedGainBits * boost.priceRatio
    return Math.ceil(Math.max(boost.minCost, raw))
  }

  /** Чому буст зараз не можна купити: 'active' | 'blast' | null */
  boostBlockReason(boost: Boost, at: number = Date.now()): BoostBlockReason {
    const current = this.getActiveBoost(at)
    if (current && current.id === boost.id) return 'active'
    if (this.isBlastActive(at)) return 'blast'
    return null
  }
  canAffordBoost(boost: Boost): boolean {
    return this.walletBalance(boost.currency) >= this.boostPrice(boost)
  }
  canBuyBoost(boost: Boost): boolean {
    return !this.boostBlockReason(boost) && this.canAffordBoost(boost)
  }

  /**
   * Попередження про погіршення: новий буст слабший за діючий, а в діючого
   * лишилося > DOWNGRADE_WARNING_TIME_SHARE часу. Вибухових це не стосується.
   */
  downgradeWarning(boost: Boost, at: number = Date.now()): DowngradeWarning | null {
    const current = this.getActiveBoost(at)
    if (!current || current.group === 'blast' || boost.group === 'blast') return null
    if (boost.bonus >= current.bonus) return null
    const secondsLeft = this.boostSecondsLeft(at)
    if (secondsLeft <= current.durationSec * DOWNGRADE_WARNING_TIME_SHARE) return null
    return { current, secondsLeft }
  }

  // ---------- Доходи ----------
  bitsPerHoofRaw(at: number = Date.now()): number {
    return this.baseBitsPerHoof * (1 + this.harmonyBonus + this.boostBonus(at)) * this.eventMultiplier
  }
  bitsPerSecondRaw(at: number = Date.now()): number {
    return this.baseBitsPerSecond * (1 + this.harmonyBonus + this.boostBonus(at)) * this.eventMultiplier
  }

  // ---------- Покращення ----------
  upgradeCost(upgrade: Upgrade): number {
    return Math.ceil(upgrade.baseCost * Math.pow(upgrade.growth, this.upgradesOwned[upgrade.id]))
  }
  isMaxed(upgrade: Upgrade): boolean {
    return upgrade.maxOwned !== undefined && this.upgradesOwned[upgrade.id] >= upgrade.maxOwned
  }
  /** З'являється після першої покупки попереднього */
  isUpgradeVisible(upgrade: Upgrade): boolean {
    return !upgrade.previousId
      || this.upgradesOwned[upgrade.previousId] >= 1
      || this.upgradesOwned[upgrade.id] > 0
  }
  /** Купівля відкривається після UNLOCK_PREVIOUS_COUNT копій попереднього */
  isUpgradeUnlocked(upgrade: Upgrade): boolean {
    return !upgrade.previousId || this.upgradesOwned[upgrade.previousId] >= UNLOCK_PREVIOUS_COUNT
  }
  walletBalance(currency: Currency): number {
    return currency === 'sparks' ? this.sparksOfFriendship : this.bitsPurse
  }
  canAffordUpgrade(upgrade: Upgrade): boolean {
    return !this.isMaxed(upgrade)
      && this.isUpgradeUnlocked(upgrade)
      && this.walletBalance(upgrade.currency) >= this.upgradeCost(upgrade)
  }
  spend(currency: Currency, amount: number): void {
    if (currency === 'sparks') this.sparksOfFriendship -= amount
    else this.bitsPurse -= amount
  }

  // ---------- Дії ----------
  /** Перетворює дробовий дохід на ціле число, а залишок переносить далі */
  toWholeBits(rawAmount: number): number {
    this.fractionCarry += rawAmount
    const whole = Math.floor(this.fractionCarry + 1e-9)
    this.fractionCarry = Math.max(0, this.fractionCarry - whole)
    return whole
  }

  earnBits(wholeAmount: number): void {
    this.bitsPurse += wholeAmount
    this.totalBitsMined += wholeAmount
    const sparksDue = computeSparkProgress(this.totalBitsMined).count
    if (sparksDue > this.sparksEverGranted) {
      this.sparksOfFriendship += sparksDue - this.sparksEverGranted
      this.sparksEverGranted = sparksDue
    }
  }

  clickHoof(): number {
    const gained = this.toWholeBits(this.bitsPerHoofRaw())
    this.earnBits(gained)
    this.onStateChange(this.serialize())
    return gained
  }

  /** Викликається рівно раз на кожну повну секунду */
  passiveSecond(at: number = Date.now()): void {
    const gained = this.toWholeBits(this.bitsPerSecondRaw(at))
    if (gained > 0) this.earnBits(gained)
  }

  buyUpgrade(id: string): boolean {
    const upgrade = this.findUpgrade(id)
    if (!upgrade || !this.canAffordUpgrade(upgrade)) return false
    this.spend(upgrade.currency, this.upgradeCost(upgrade))
    this.upgradesOwned[id] += 1
    this.onStateChange(this.serialize())
    return true
  }

  /** Новий буст скасовує діючий */
  buyBoost(id: string): boolean {
    const boost = this.findBoost(id)
    if (!boost || !this.canBuyBoost(boost)) return false
    this.spend(boost.currency, this.boostPrice(boost))
    this.activeBoost = { id, until: Date.now() + boost.durationSec * 1000 }
    this.onStateChange(this.serialize())
    return true
  }

  /** Поки міняє лише ім'я. Сюди ж згодом стануть вигляд і бонуси персонажа. */
  setCharacter(name: string): boolean {
    const chosen = name.trim() || DEFAULT_CHARACTER
    if (chosen === this.characterName) return false
    this.characterName = chosen
    this.onStateChange(this.serialize())
    return true
  }

  /** Повідомити підписників, що стан варто зберегти. */
  notifyStateChange(): void {
    this.onStateChange(this.serialize())
  }

  // ---------- Збереження / завантаження ----------
  serialize(): ClickerState {
    return {
      bitsPurse: this.bitsPurse,
      sparksOfFriendship: this.sparksOfFriendship,
      totalBitsMined: this.totalBitsMined,
      sparksEverGranted: this.sparksEverGranted,
      fractionCarry: this.fractionCarry,
      upgradesOwned: { ...this.upgradesOwned },
      activeBoost: this.activeBoost ? { ...this.activeBoost } : null,
      characterName: this.characterName,
    }
  }

  loadState(data: Partial<ClickerState> | null | undefined): void {
    const source = data ?? {}
    this.bitsPurse = Math.floor(Number(source.bitsPurse)) || 0
    this.sparksOfFriendship = Math.floor(Number(source.sparksOfFriendship)) || 0
    this.totalBitsMined = Math.floor(Number(source.totalBitsMined)) || 0
    this.sparksEverGranted = Math.floor(Number(source.sparksEverGranted)) || 0
    this.fractionCarry = Number(source.fractionCarry) || 0
    ponyUpgradeCatalog.forEach(upgrade => {
      let owned = Number(source.upgradesOwned?.[upgrade.id]) || 0
      if (upgrade.maxOwned !== undefined) owned = Math.min(owned, upgrade.maxOwned)
      this.upgradesOwned[upgrade.id] = owned
    })
    this.characterName = typeof source.characterName === 'string' && source.characterName.trim()
      ? source.characterName
      : DEFAULT_CHARACTER
    const saved = source.activeBoost
    this.activeBoost = saved && this.findBoost(saved.id) && Number(saved.until) > 0
      ? { id: saved.id, until: Number(saved.until) }
      : null
  }
}
