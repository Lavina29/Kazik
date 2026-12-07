/* Показ результатів: усе, що стосується виводу в консоль, зібрано тут. */

import type { Pony } from "../ponies/pony.js"

/** Один крут одним рядком: «5★ Mari (Єдиноріг) — банерна». */
export const formatPull = (char: Pony | undefined): string => {
    if (!char) return "3★ — нічого цікавого"
    const stars = "★".repeat(char.rarity)
    return `${stars} ${char.name} (${char.kindName}) — ${char.standart ? "стандартна" : "банерна"}`
}

/** Скільки чого випало за серію крутів. */
export const summarize = (pulls: (Pony | undefined)[]): string => {
    const five = pulls.filter(char => char?.rarity === 5).length
    const four = pulls.filter(char => char?.rarity === 4).length
    return `Усього ${pulls.length} крутів: 5★ — ${five}, 4★ — ${four}, решта — порожні`
}
