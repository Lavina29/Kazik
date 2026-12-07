/* Один крут банера: що випало. Нічого не друкує — результат повертається,
   а показом займається report.ts

   Крут дає або поні (5★ / 4★), або матеріал прокачки (3★): порожніх
   круток більше немає. */

import { Pull } from "./core.js"
import { rollMaterial } from "../materials/drop.js"
import type { Material } from "../materials/types.js"
import { Pony, type Rarity } from "../ponies/pony.js"
import "../ponies/roster.js" // реєструє поні в Pony.all

export type PullOutcome =
    | { kind: "pony"; pony: Pony }
    | { kind: "material"; material: Material; amount: number }

/** Поні з результату крутки, якщо вона там є. */
export const ponyOf = (outcome: PullOutcome): Pony | undefined =>
    outcome.kind === "pony" ? outcome.pony : undefined

/** Яке поле гаранта відповідає рідкості. */
const GUARANTEE_FIELD = {
    5: "garant",
    4: "garant_4",
} as const satisfies Record<Rarity, keyof Pull>

/** Випадкова поні зі списку (undefined, якщо список порожній). */
const pickRandom = (baner: Pull, pool: Pony[]): Pony | undefined =>
    pool[baner.random(0, pool.length - 1)]

/**
 * 50/50 + гарант — однаково для 5★ і 4★:
 * виграли (або маємо гарант) — банерна поні і гарант згорає,
 * програли — стандартна, а наступний раз банерна гарантовано.
 */
const dropOfRarity = (baner: Pull, rarity: Rarity): Pony | undefined => {
    const guaranteeField = GUARANTEE_FIELD[rarity]
    const byRarity = Pony.findByRarity(rarity)

    const wonCoinFlip = baner.random(0, 1) === 1
    const isBanerChar = wonCoinFlip || baner[guaranteeField]

    const pool = isBanerChar
        ? Pony.findNonStandard(byRarity)
        : Pony.findStandard(byRarity)

    baner[guaranteeField] = !isBanerChar
    return pickRandom(baner, pool)
}

/** Крут банера: 5★, інакше 4★, інакше матеріал прокачки. */
export const drop = (baner: Pull): PullOutcome => {
    const pony = baner.pulling_5()
        ? dropOfRarity(baner, 5)
        : baner.pulling_4()
            ? dropOfRarity(baner, 4)
            : undefined

    return pony
        ? { kind: "pony", pony }
        : { kind: "material", ...rollMaterial(baner.random) }
}
