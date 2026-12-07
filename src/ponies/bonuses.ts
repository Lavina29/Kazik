/* Бонуси — єдина «мова ефектів» гри. Усе, що вміє дати вузол древа,
   пасивка чи ульта, описується цими полями, а клікер лише підсумовує їх.
   Додати новий вид бонусу = додати поле сюди й урахувати його в PonyClicker. */

export interface Bonuses {
  /** +N бітсів за клік */
  perHoof: number
  /** +N бітсів щосекунди */
  perSecond: number
  /** +частка до бітсів за клік (0.05 = +5%) */
  hoofPercent: number
  /** +частка до бітсів щосекунди */
  secondPercent: number
  /** +частка до всіх бітсів (те, чим раніше були Елементи Гармонії) */
  allPercent: number
  /** шанс критичного кліку, 0..1 */
  critChance: number
  /** +частка до сили криту понад базові ×2 */
  critPower: number
  /** +частка до тривалості куплених бустів */
  boostTimePercent: number
  /** шанс отримати ще одну Іскру понад належну */
  sparkLuck: number
  /** +N енергії ульти за клік понад базову одиницю */
  energyPerClick: number
  /** +частка до сили ульти */
  ultPowerPercent: number
  /** +N секунд до тривалості ульти */
  ultSeconds: number
}

/** Те, що дає одна навичка: лише ті поля, які їй потрібні. */
export type BonusGift = Partial<Bonuses>

export const NO_BONUSES: Bonuses = {
  perHoof: 0,
  perSecond: 0,
  hoofPercent: 0,
  secondPercent: 0,
  allPercent: 0,
  critChance: 0,
  critPower: 0,
  boostTimePercent: 0,
  sparkLuck: 0,
  energyPerClick: 0,
  ultPowerPercent: 0,
  ultSeconds: 0,
}

export const bonusKeys = Object.keys(NO_BONUSES) as (keyof Bonuses)[]

/** Скласти кілька наборів бонусів в один. */
export function sumBonuses(parts: Iterable<BonusGift>): Bonuses {
  const total = { ...NO_BONUSES }
  for (const part of parts) {
    for (const key of bonusKeys) total[key] += part[key] ?? 0
  }
  return total
}

/** Помножити бонус: другий рівень вузла, посилена ульта тощо. */
export function scaleBonuses(gift: BonusGift, factor: number): BonusGift {
  const scaled: BonusGift = {}
  for (const key of bonusKeys) {
    const value = gift[key]
    if (value) scaled[key] = value * factor
  }
  return scaled
}
