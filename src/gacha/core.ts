/* Шанси та гарант: вирішує лише «якої рідкості цей крут», без персонажів.
   Числа можна перевизначити — цим користуються івенти (src/events). */

/** Налаштування банера. Івент передає сюди лише те, що змінює. */
export interface PullRates {
    /** базовий шанс 5★ у відсотках */
    initial_chance_5: number
    /** базовий шанс 4★ у відсотках */
    initial_chance_4: number
    /** м'який гарант: з цього кроку шанс починає рости */
    soft_pity_5: number
    /** жорсткий гарант: на цьому кроці 5★ видається напевно */
    hard_pity_5: number
    /** на скільки відсотків росте шанс після м'якого гаранта */
    chance_step_5: number
    hard_pity_4: number
}

/** Звичайні правила банера — те, з чим гра жила до івентів. */
export const DEFAULT_RATES: PullRates = {
    initial_chance_5: 0.6,
    initial_chance_4: 5.1,
    soft_pity_5: 73,
    hard_pity_5: 90,
    chance_step_5: 5.8,
    hard_pity_4: 10,
}

export class Pull {
    /** гарант банерного персонажа на 5★ (після програного 50/50) */
    garant = false
    /** те саме для 4★ */
    garant_4 = false
    /** круток без 5★ підряд */
    pulls = 0
    /** круток без 4★ підряд */
    pulls_4 = 0

    readonly initial_chance_5: number
    readonly initial_chance_4: number
    readonly soft_pity_5: number
    readonly hard_pity_5: number
    readonly chance_step_5: number
    readonly hard_pity_4: number

    /** поточний шанс 5★: росте після м'якого гаранта й падає назад після 5★ */
    chance: number

    /** @param rates — чого немає, те береться з DEFAULT_RATES */
    constructor(rates: Partial<PullRates> = {}) {
        const settings: PullRates = { ...DEFAULT_RATES, ...rates }
        this.initial_chance_5 = settings.initial_chance_5
        this.initial_chance_4 = settings.initial_chance_4
        this.soft_pity_5 = settings.soft_pity_5
        this.hard_pity_5 = settings.hard_pity_5
        this.chance_step_5 = settings.chance_step_5
        this.hard_pity_4 = settings.hard_pity_4
        this.chance = this.initial_chance_5
    }

    random = (min: number, max: number) => {
        return Math.floor(Math.random() * (max - min + 1)) + min
    }

    pulling_5(): boolean {
        const res = (this.random(0, 10000)) / 100

        if (this.pulls >= this.hard_pity_5 || res <= this.chance) {
            this.pulls = 0
            this.chance = this.initial_chance_5
            return true
        }
        if (this.pulls >= this.soft_pity_5) {
            this.chance += this.chance_step_5
        }
        if (this.pulls < this.hard_pity_5) this.pulls++
        return false
    }

    pulling_4(): boolean {
        const res = (this.random(0, 10000)) / 100

        if (this.pulls_4 >= this.hard_pity_4 || res <= this.initial_chance_4) {
            this.pulls_4 = 0
            return true
        }
        this.pulls_4++
        return false
    }
}
