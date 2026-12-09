/* Шанси та гарант: вирішує лише «якої рідкості цей крут», без персонажів.

   Лічильники гаранта — це прогрес, тому вони вміють лягати в збереження
   (serialize / restore) і разом з ним ідуть у хмару. Інакше гарант згорав
   би при кожному відкритті сторінки банера. */

/** Лічильники гаранта в тому вигляді, в якому вони лежать у збереженні. */
export interface PityState {
    /** круток без 5★ підряд */
    pulls: number
    /** круток без 4★ підряд */
    pulls_4: number
    /** поточний шанс 5★ у відсотках */
    chance: number
    /** виграний гарант банерної 5★ */
    garant: boolean
    /** те саме для 4★ */
    garant_4: boolean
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
    readonly initial_chance_5 = 0.6
    chance = this.initial_chance_5
    readonly initial_chance_4 = 5.1

    /** м'який гарант: з цього кроку шанс починає рости */
    readonly soft_pity_5 = 73
    /** жорсткий гарант: на цьому кроці 5★ видається напевно */
    readonly hard_pity_5 = 90
    readonly chance_step_5 = 5.8
    readonly hard_pity_4 = 10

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

    /** Лічильники для збереження. */
    serialize(): PityState {
        return {
            pulls: this.pulls,
            pulls_4: this.pulls_4,
            chance: this.chance,
            garant: this.garant,
            garant_4: this.garant_4,
        }
    }

    /**
     * Банер із збереження. Сміття, порожнечу й числа поза межами мовчки
     * замінюємо початковими значеннями — зіпсоване збереження не повинно
     * ні ламати гру, ні дарувати вічний гарант.
     */
    static restore(state: PityState | null | undefined): Pull {
        const baner = new Pull()
        if (!state || typeof state !== 'object') return baner

        baner.pulls = clamp(state.pulls, 0, baner.hard_pity_5)
        baner.pulls_4 = clamp(state.pulls_4, 0, baner.hard_pity_4)
        baner.chance = clamp(state.chance, baner.initial_chance_5, 100)
        baner.garant = state.garant === true
        baner.garant_4 = state.garant_4 === true
        return baner
    }
}

/** Число зі збереження в межах [min, max]; не число — min. */
function clamp(value: unknown, min: number, max: number): number {
    const number = Number(value)
    if (!Number.isFinite(number)) return min
    return Math.min(max, Math.max(min, number))
}
