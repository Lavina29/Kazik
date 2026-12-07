/* Шанси та гарант: вирішує лише «якої рідкості цей крут», без персонажів. */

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
}
