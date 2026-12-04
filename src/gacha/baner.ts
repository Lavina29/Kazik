/* Один крут банера: що випало. Нічого не друкує — результат повертається,
   а показом займається report.ts */

import { Pull } from "./core.js"
import { Character, type Rarity } from "./char.js"
import "./roster.js" // реєструє персонажів у Character.all

/** Яке поле гаранта відповідає рідкості. */
const GUARANTEE_FIELD = {
    5: "garant",
    4: "garant_4",
} as const satisfies Record<Rarity, keyof Pull>

/** Випадковий персонаж зі списку (undefined, якщо список порожній). */
const pickRandom = (baner: Pull, pool: Character[]): Character | undefined =>
    pool[baner.random(0, pool.length - 1)]

/**
 * 50/50 + гарант — однаково для 5★ і 4★:
 * виграли (або маємо гарант) — банерний персонаж і гарант згорає,
 * програли — стандартний, а наступний раз банерний гарантовано.
 */
const dropOfRarity = (baner: Pull, rarity: Rarity): Character | undefined => {
    const guaranteeField = GUARANTEE_FIELD[rarity]
    const byRarity = Character.findByRarity(rarity)

    const wonCoinFlip = baner.random(0, 1) === 1
    const isBanerChar = wonCoinFlip || baner[guaranteeField]

    const pool = isBanerChar
        ? Character.findNonStandartChar(byRarity)
        : Character.findStandardChar(byRarity)

    baner[guaranteeField] = !isBanerChar
    return pickRandom(baner, pool)
}

/** Крут банера: 5★, інакше 4★, інакше нічого. */
export const drop = (baner: Pull): Character | undefined => {
    if (baner.pulling_5()) return dropOfRarity(baner, 5)
    if (baner.pulling_4()) return dropOfRarity(baner, 4)
    return undefined
}
