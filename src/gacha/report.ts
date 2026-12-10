/* Показ результатів: усе, що стосується виводу в консоль, зібрано тут. */

import type { PullOutcome } from "./drop.js"

/** Один крут одним рядком: «5★ Fallenstar (Єдиноріг) — банерна» або «3★ Хмарне перо ×12».
    Це чистий текст — для консолі й заголовків. Камінець матеріалу малює той,
    хто працює з DOM (див. gacha-screen/view.ts і reveal.ts). */
export const formatPull = (outcome: PullOutcome): string => {
    if (outcome.kind === "material") {
        return `3★ ${outcome.material.name} ×${outcome.amount}`
    }
    const { pony } = outcome
    const stars = "★".repeat(pony.rarity)
    return `${stars} ${pony.name} (${pony.kindName}) — ${pony.standart ? "стандартна" : "банерна"}`
}

/** Скільки чого випало за серію крутів. */
export const summarize = (pulls: PullOutcome[]): string => {
    const ponies = pulls.filter(outcome => outcome.kind === "pony")
    const five = ponies.filter(outcome => outcome.pony.rarity === 5).length
    const four = ponies.filter(outcome => outcome.pony.rarity === 4).length
    const materials = pulls.length - ponies.length
    return `Усього ${pulls.length} крутів: 5★ — ${five}, 4★ — ${four}, матеріалів — ${materials}`
}
