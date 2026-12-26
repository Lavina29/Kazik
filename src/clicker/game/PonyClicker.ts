/* ====================================================================
   Правила гри. Цей файл не знає ні про сторінку, ні про localStorage:
   лише числа, покупки й стан. Через це його можна запускати в тестах
   і (за потреби) на сервері.

   Зв'язок із зовнішнім світом:
     game.serialize()        -> об'єкт стану для збереження/відправки
     game.loadState(obj)     -> завантажити стан
     options.onStateChange   -> викликається після змін

   Звідки беруться бонуси:
     покращення магазину     -> upgradesOwned (бітси за клік і за секунду)
     древо навичок           -> skillLevels + обрана поні (src/ponies)
     бусти та ульта          -> тимчасові, рахуються від Date.now()

   Увага: час дії бустів і ульти рахується через Date.now(); при реальному
   запуску сервер має перевіряти покупки та таймери сам.
   ==================================================================== */

import {
  ASSUMED_CLICKS_PER_SECOND,
  NEWBIE_PULL_COST_SPARKS,
  PULL_COST_SPARKS,
  BASE_CRIT_MULTIPLIER,
  BASE_ENERGY_PER_CLICK,
  DEFAULT_ENERGY_CAP,
  ULT_COOLDOWN_SEC,
  ULT_POWER_MULTIPLIER,
  DOWNGRADE_WARNING_TIME_SHARE,
  SPARKS_PER_TIER,
  UNLOCK_PREVIOUS_COUNT,
} from '../config.js'
import { ponyBoostCatalog } from '../data/boosts.js'
import { ponyUpgradeCatalog } from '../data/upgrades.js'
import { scaleBonuses, sumBonuses, type BonusGift, type Bonuses } from '../../ponies/bonuses.js'
import { locationOfPony, placePony, sanitizeBoard, withoutPony } from '../../locations/board.js'
import { boardBonuses } from '../../locations/buffs.js'
import type { BoardState, PlaceResult, Placement } from '../../locations/types.js'
import { materialCatalog } from '../../materials/catalog.js'
import { findSkillNode, skillNodes } from '../../ponies/catalog.js'
import type { PityState } from '../../gacha/core.js'
import { ponyIdOf, skillIdOf } from '../../ponies/legacy.js'
import { Pony } from '../../ponies/pony.js'
import { isNodeMaxed, isNodeUnlocked, nodeCost, permanentBonuses } from '../../ponies/power.js'
import { STARTER_PONY_ID } from '../../ponies/roster.js' // заразом реєструє поні в Pony.all
import type { Ultimate } from '../../ponies/skills.js'
import { HARMONY_MIGRATION, type SkillNode } from '../../ponies/trees.js'
import { computeSparkProgress, sparkCostOfTier } from './sparks.js'
import type { ActiveBoost, ActiveUlt, Boost, BoostBlockReason, ClickResult, ClickerState, Currency, DowngradeWarning, SparkProgress, Upgrade, UpgradeKind } from '../types.js'

export interface PonyClickerOptions {
  onStateChange?: (state: ClickerState) => void
  /** Випадковість — окремо, щоб тести могли підставити свою. */
  random?: () => number
}

export class PonyClicker {
  private readonly onStateChange: (state: ClickerState) => void
  private readonly random: () => number
  /** Порахований набір постійних бонусів; скидається після кожної зміни. */
  private bonusCache: Bonuses | null = null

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
  /** id обраної поні: від неї залежать класові та персональні навички */
  characterId: string = STARTER_PONY_ID
  /** куплені рівні вузлів древа навичок */
  skillLevels: Record<string, number> = {}
  /** накопичена кліками енергія ульти */
  ultEnergy = 0
  /** увімкнена ульта, якщо є */
  activeUlt: ActiveUlt | null = null
  /** коли ульту можна вмикати знову: перепочинок іде після того, як вона згасне */
  ultReadyAt = 0
  /** матеріали прокачки: id матеріалу -> скільки є */
  materials: Record<string, number> = {}
  /** чи вибито вже хоч одну поні; поки ні — крутки дешевші */
  hasPulledPony = false
  /** поні на полях локацій; їхні баффи входять у постійні бонуси */
  board: BoardState = {}
  /**
   * Лічильники гаранта на банері. Гра їх не рахує — це робить Pull
   * (src/gacha/core.ts); збереження лише возить їх між сторінками й у хмару.
   */
  pity: PityState | null = null
  /** коли цей стан востаннє записали; 0 — ще жодного разу */
  updatedAt = 0

  constructor(options: PonyClickerOptions = {}) {
    this.onStateChange = options.onStateChange ?? (() => {})
    this.random = options.random ?? Math.random
    ponyUpgradeCatalog.forEach(upgrade => { this.upgradesOwned[upgrade.id] = 0 })
  }

  findUpgrade(id: string | null): Upgrade | undefined {
    return ponyUpgradeCatalog.find(upgrade => upgrade.id === id)
  }
  findBoost(id: string | null): Boost | undefined {
    return ponyBoostCatalog.find(boost => boost.id === id)
  }

  // ---------- Поні та її навички ----------
  /** Обрана поні; null — хіба що в збереженні невідомий id. */
  get pony(): Pony | null {
    return Pony.findById(this.characterId) ?? null
  }

  /**
   * Постійні бонуси: стовбур «Гармонія» + гілка класу + пасивки обраної поні
   * + баффи поні, що стоять на полях локацій (src/locations).
   */
  get bonuses(): Bonuses {
    if (!this.bonusCache) {
      this.bonusCache = sumBonuses([permanentBonuses(this.skillLevels, this.pony), boardBonuses(this.board)])
    }
    return this.bonusCache
  }

  /** Бонуси просто зараз: постійні плюс ульта, якщо вона ввімкнена. */
  powerAt(at: number = Date.now()): Bonuses {
    const fromUlt = this.ultGift(at)
    return fromUlt ? sumBonuses([this.bonuses, fromUlt]) : this.bonuses
  }

  /** Після будь-якої зміни навичок чи поні бонуси треба перерахувати. */
  private forgetBonuses(): void {
    this.bonusCache = null
  }

  // ---------- Базові значення ----------
  sumOwned(kind: UpgradeKind): number {
    return ponyUpgradeCatalog
      .filter(upgrade => upgrade.kind === kind)
      .reduce((sum, upgrade) => sum + upgrade.value * this.upgradesOwned[upgrade.id], 0)
  }
  /** Бітси за клік без бустів і ульти — від цього рахуються ціни бустів. */
  get baseBitsPerHoof(): number { return 1 + this.sumOwned('hoof') + this.bonuses.perHoof }
  get baseBitsPerSecond(): number { return this.sumOwned('bakery') + this.bonuses.perSecond }
  /** Постійний відсоток до всіх бітсів (колишні Елементи Гармонії). */
  get harmonyBonus(): number { return Math.round(this.bonuses.allPercent * 10000) / 10000 }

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
  /** Скільки буст протримається саме в нас: земні поні вміють його розтягнути. */
  boostDurationSec(boost: Boost): number {
    return boost.durationSec * (1 + this.bonuses.boostTimePercent)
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

  // ---------- Ульта ----------
  /** Ульта обраної поні — навіть якщо вузол у древі ще не куплений. */
  get ultimate(): Ultimate | null {
    return this.pony?.skills.ultimate ?? null
  }
  /** Вузол ульти куплений — кнопкою вже можна користуватися. */
  get isUltimateUnlocked(): boolean {
    const ult = this.ultimate
    return !!ult && this.skillLevel(ult.id) > 0
  }
  /** Повна шкала енергії. Поки ульти немає — просто межа, щоб не росло вічно. */
  get ultEnergyMax(): number {
    return this.isUltimateUnlocked && this.ultimate ? this.ultimate.energyCost : DEFAULT_ENERGY_CAP
  }
  /** Скільки секунд протримається ульта: «Шлях алікорна» та подібні додають. */
  ultDurationSec(ult: Ultimate): number {
    return ult.durationSec + this.bonuses.ultSeconds
  }
  /** Ульта, що працює просто зараз (її могла ввімкнути й інша поні). */
  getActiveUlt(at: number = Date.now()): Ultimate | null {
    if (!this.activeUlt || this.activeUlt.until <= at) return null
    return Pony.findById(this.activeUlt.pony)?.skills.ultimate ?? null
  }
  ultSecondsLeft(at: number = Date.now()): number {
    if (!this.activeUlt || !this.getActiveUlt(at)) return 0
    return Math.max(0, Math.ceil((this.activeUlt.until - at) / 1000))
  }
  /** Скільки секунд перепочинку лишилося; 0 — ульта вже готова. */
  ultCooldownLeft(at: number = Date.now()): number {
    if (this.getActiveUlt(at)) return 0
    return Math.max(0, Math.ceil((this.ultReadyAt - at) / 1000))
  }
  /** Бонуси ввімкненої ульти, посилені навичками на силу ульти. */
  private ultGift(at: number): BonusGift | null {
    const ult = this.getActiveUlt(at)
    if (!ult) return null
    return scaleBonuses(ult.bonuses, ULT_POWER_MULTIPLIER * (1 + this.bonuses.ultPowerPercent))
  }
  canCastUlt(at: number = Date.now()): boolean {
    const ult = this.ultimate
    if (!ult || !this.isUltimateUnlocked || this.getActiveUlt(at)) return false
    return at >= this.ultReadyAt && this.ultEnergy >= ult.energyCost
  }
  /**
   * Увімкнути ульту: енергія згорає, бонуси діють ultDurationSec секунд,
   * а далі ще ULT_COOLDOWN_SEC секунд перепочинку.
   */
  castUlt(at: number = Date.now()): boolean {
    const ult = this.ultimate
    if (!ult || !this.canCastUlt(at)) return false
    const until = at + this.ultDurationSec(ult) * 1000
    this.activeUlt = { pony: this.characterId, until }
    this.ultReadyAt = until + ULT_COOLDOWN_SEC * 1000
    this.ultEnergy = 0
    this.announce()
    return true
  }

  // ---------- Древо навичок ----------
  findSkill(id: string): SkillNode | undefined {
    return findSkillNode(id)
  }
  skillLevel(id: string): number {
    return this.skillLevels[id] ?? 0
  }
  isSkillUnlocked(node: SkillNode): boolean {
    return isNodeUnlocked(node, this.skillLevels)
  }
  isSkillMaxed(node: SkillNode): boolean {
    return isNodeMaxed(node, this.skillLevels)
  }
  /** Ціна наступного рівня вузла. */
  skillCost(node: SkillNode): number {
    return nodeCost(node, this.skillLevel(node.id))
  }
  /** Скільки такої валюти (чи матеріалу) є на цей вузол. */
  skillBalance(node: SkillNode): number {
    return node.cost.currency === 'material'
      ? this.materialBalance(node.cost.materialId)
      : this.walletBalance(node.cost.currency)
  }
  canBuySkill(node: SkillNode): boolean {
    return this.isSkillUnlocked(node)
      && !this.isSkillMaxed(node)
      && this.skillBalance(node) >= this.skillCost(node)
  }
  buySkill(id: string): boolean {
    const node = this.findSkill(id)
    if (!node || !this.canBuySkill(node)) return false

    const price = this.skillCost(node)
    if (node.cost.currency === 'material' && node.cost.materialId) {
      this.materials[node.cost.materialId] = this.materialBalance(node.cost.materialId) - price
    } else if (node.cost.currency !== 'material') {
      this.spend(node.cost.currency, price)
    }
    this.skillLevels[id] = this.skillLevel(id) + 1
    this.forgetBonuses()
    this.announce()
    return true
  }

  // ---------- Доходи ----------
  bitsPerHoofRaw(at: number = Date.now()): number {
    const power = this.powerAt(at)
    const base = 1 + this.sumOwned('hoof') + power.perHoof
    return base * (1 + power.allPercent + power.hoofPercent + this.boostBonus(at))
  }
  bitsPerSecondRaw(at: number = Date.now()): number {
    const power = this.powerAt(at)
    const base = this.sumOwned('bakery') + power.perSecond
    return base * (1 + power.allPercent + power.secondPercent + this.boostBonus(at))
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

  // ---------- Матеріали прокачки ----------
  /** Скільки такого матеріалу зараз є. */
  materialBalance(id: string | undefined): number {
    return id ? this.materials[id] ?? 0 : 0
  }
  /** Поповнення з банера (див. src/gacha-screen/main.ts). */
  addMaterial(id: string, amount: number): void {
    if (amount <= 0) return
    this.materials[id] = this.materialBalance(id) + amount
    this.announce()
  }

  // ---------- Банер ----------
  /** Ціна крутки: новачкові — дешевше, поки не вибив першу поні. */
  get pullCost(): number {
    return this.hasPulledPony ? PULL_COST_SPARKS : NEWBIE_PULL_COST_SPARKS
  }
  /** Звичайна ціна — щоб показати, від чого саме знижка. */
  get fullPullCost(): number {
    return PULL_COST_SPARKS
  }
  /** Чи діє зараз знижка новачка. */
  get hasNewbieDiscount(): boolean {
    return !this.hasPulledPony
  }
  /** Чи вистачає Іскор на крутку. */
  canPull(): boolean {
    return this.sparksOfFriendship >= this.pullCost
  }
  /**
   * Чи вистачає Іскор на серію з кількох круток за теперішньою ціною.
   *
   * Ціна серії — оцінка, а не обіцянка: знижка новачка згасає на першій
   * поні, тож решта круток у тій самій серії може подорожчати. Тому
   * платимо ми все одно покруточно, а серія чесно зупиняється, щойно
   * Іскри скінчились.
   */
  canPullMany(count: number): boolean {
    return this.sparksOfFriendship >= this.pullCost * count
  }
  /** Списати Іскри за крутку. false — не вистачило, крутити не можна. */
  payForPull(): boolean {
    if (!this.canPull()) return false
    this.sparksOfFriendship -= this.pullCost
    this.announce()
    return true
  }
  /**
   * Запам'ятати, що поні вже вибито: знижка новачка на цьому закінчується.
   * Кличеться і коли поні щойно випала, і коли в історії вже щось є
   * (щоб старі збереження не отримали знижку заднім числом).
   */
  notePonyPulled(): boolean {
    if (this.hasPulledPony) return false
    this.hasPulledPony = true
    this.announce()
    return true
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
      const granted = sparksDue - this.sparksEverGranted
      this.sparksOfFriendship += granted + this.luckySparks(granted)
      this.sparksEverGranted = sparksDue
    }
  }

  /** Єдинороги вміють розщепити Іскру: кожна має шанс прийти вдвох. */
  private luckySparks(granted: number): number {
    const luck = this.bonuses.sparkLuck
    if (luck <= 0) return 0
    let extra = 0
    for (let i = 0; i < granted; i++) if (this.random() < luck) extra++
    return extra
  }

  clickHoof(at: number = Date.now()): ClickResult {
    const power = this.powerAt(at)
    const crit = power.critChance > 0 && this.random() < power.critChance
    const multiplier = crit ? BASE_CRIT_MULTIPLIER + power.critPower : 1

    const gained = this.toWholeBits(this.bitsPerHoofRaw(at) * multiplier)
    this.earnBits(gained)
    this.ultEnergy = Math.min(this.ultEnergyMax, this.ultEnergy + BASE_ENERGY_PER_CLICK + this.bonuses.energyPerClick)
    this.announce()
    return { gained, crit }
  }

  /** Викликається рівно раз на кожну повну секунду. Повертає намайнене. */
  passiveSecond(at: number = Date.now()): number {
    const gained = this.toWholeBits(this.bitsPerSecondRaw(at))
    if (gained > 0) this.earnBits(gained)
    return gained
  }

  buyUpgrade(id: string): boolean {
    const upgrade = this.findUpgrade(id)
    if (!upgrade || !this.canAffordUpgrade(upgrade)) return false
    this.spend(upgrade.currency, this.upgradeCost(upgrade))
    this.upgradesOwned[id] += 1
    this.announce()
    return true
  }

  /** Новий буст скасовує діючий */
  buyBoost(id: string): boolean {
    const boost = this.findBoost(id)
    if (!boost || !this.canBuyBoost(boost)) return false
    this.spend(boost.currency, this.boostPrice(boost))
    this.activeBoost = { id, until: Date.now() + this.boostDurationSec(boost) * 1000 }
    this.announce()
    return true
  }

  // ---------- Поле локацій ----------
  /** Де зараз стоїть поні (за її id): id локації або null. */
  placedLocation(pony: string): string | null {
    return locationOfPony(this.board, pony)
  }

  /**
   * Поставити (або переставити) поні на поле локації. Поні, чия ульта
   * зараз обрана, на поле не ставиться — це правило поля (див. placePony).
   */
  placeOnBoard(locationId: string, placement: Placement): PlaceResult {
    const result = placePony(this.board, locationId, placement, this.characterId)
    if (result.ok) {
      this.board = result.board
      this.forgetBonuses()
      this.announce()
    }
    return result
  }

  /** Зняти поні з поля. false — вона й так не стояла. */
  removeFromBoard(pony: string): boolean {
    if (this.placedLocation(pony) === null) return false
    this.board = withoutPony(this.board, pony)
    this.forgetBonuses()
    this.announce()
    return true
  }

  /**
   * Зміна поні міняє і клас, і персональні навички — бонуси перераховуються.
   * Поні, що стоїть на полі, обрати не можна: або на полі, або в ульті.
   */
  setCharacter(id: string): boolean {
    const chosen = id.trim() || STARTER_PONY_ID
    if (chosen === this.characterId) return false
    if (this.placedLocation(chosen) !== null) return false
    this.characterId = chosen
    this.forgetBonuses()
    this.ultEnergy = Math.min(this.ultEnergy, this.ultEnergyMax)
    this.announce()
    return true
  }

  /** Запам'ятати лічильники гаранта після крутки. */
  setPity(state: PityState): void {
    this.pity = { ...state }
    this.announce()
  }

  /** Повідомити підписників, що стан варто зберегти. */
  notifyStateChange(): void {
    this.announce()
  }

  /**
   * Стан змінився: позначаємо час і повідомляємо підписників. Час потрібен,
   * щоб сторінки вміли розрізняти, чия копія стану свіжіша (див. save.ts).
   */
  private announce(): void {
    this.updatedAt = Date.now()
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
      characterId: this.characterId,
      skillLevels: { ...this.skillLevels },
      materials: { ...this.materials },
      hasPulledPony: this.hasPulledPony,
      pity: this.pity ? { ...this.pity } : null,
      ultEnergy: this.ultEnergy,
      activeUlt: this.activeUlt ? { ...this.activeUlt } : null,
      ultReadyAt: this.ultReadyAt,
      board: Object.fromEntries(Object.entries(this.board).map(([id, list]) => [id, list.map(item => ({ ...item }))])),
      updatedAt: this.updatedAt,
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
    this.characterId = readCharacterId(source)
    this.skillLevels = readSkillLevels(source)
    this.materials = readMaterials(source)
    this.hasPulledPony = source.hasPulledPony === true
    // Перевіряє лічильники сам Pull.restore — тут лише возимо їх далі.
    this.pity = source.pity && typeof source.pity === 'object' ? { ...source.pity } : null
    this.updatedAt = Math.floor(Number(source.updatedAt)) || 0
    // Розстановку чистимо від усього невалідного; поні в ульті з поля знімається.
    this.board = sanitizeBoard(source.board, this.characterId)
    this.forgetBonuses()

    const saved = source.activeBoost
    this.activeBoost = saved && this.findBoost(saved.id) && Number(saved.until) > 0
      ? { id: saved.id, until: Number(saved.until) }
      : null

    const savedUlt = source.activeUlt
    const ultPony = savedUlt && typeof savedUlt.pony === 'string' ? ponyIdOf(savedUlt.pony) : null
    this.activeUlt = savedUlt && ultPony && Pony.findById(ultPony) && Number(savedUlt.until) > 0
      ? { pony: ultPony, until: Number(savedUlt.until) }
      : null
    this.ultEnergy = Math.max(0, Math.min(Math.floor(Number(source.ultEnergy)) || 0, this.ultEnergyMax))
    // У старих збереженнях перепочинку ще немає — тоді ульта просто готова.
    this.ultReadyAt = Math.max(0, Math.floor(Number(source.ultReadyAt)) || 0)
  }
}

/**
 * Рівні вузлів древа зі збереження. Заразом переносимо старі Елементи
 * Гармонії з магазину в стовбур древа — щоб куплене за Іскри не пропало.
 */
function readSkillLevels(source: Partial<ClickerState>): Record<string, number> {
  const levels: Record<string, number> = {}
  // Вузли поні колись звалися за іменем («artem.ult»), тепер — за id («honey.ult»).
  const saved = new Map(Object.entries(source.skillLevels ?? {}).map(([id, level]) => [skillIdOf(id), level]))

  for (const node of skillNodes) {
    const level = Math.floor(Number(saved.get(node.id))) || 0
    if (level > 0) levels[node.id] = Math.min(level, node.maxLevel)
  }
  for (const [oldId, nodeId] of Object.entries(HARMONY_MIGRATION)) {
    if ((Number(source.upgradesOwned?.[oldId]) || 0) > 0) levels[nodeId] = 1
  }
  return levels
}

/**
 * Обрана поні зі збереження. Старі збереження тримали тут ім'я («Artem»),
 * нові — постійний id («honey»); ponyIdOf розуміє і те, і те. Порожньо —
 * це новий гравець: йому дістається стартова поні.
 */
function readCharacterId(source: Partial<ClickerState>): string {
  const legacy = (source as { characterName?: unknown }).characterName
  const saved = typeof source.characterId === 'string' && source.characterId.trim()
    ? source.characterId
    : typeof legacy === 'string' && legacy.trim() ? legacy : ''
  return saved ? ponyIdOf(saved) : STARTER_PONY_ID
}

/** Матеріали зі збереження: лишаємо тільки відомі й тільки додатні. */
function readMaterials(source: Partial<ClickerState>): Record<string, number> {
  const purse: Record<string, number> = {}
  for (const material of materialCatalog) {
    const saved = Math.floor(Number(source.materials?.[material.id])) || 0
    if (saved > 0) purse[material.id] = saved
  }
  return purse
}
