/* Показ результатів: усе, що стосується виводу в консоль, зібрано тут. */

import { Character } from "./char.js"

/** Один крут одним рядком: «5★ Mari — банерний». */
export const formatPull = (char: Character | undefined): string => {
    if (!char) return "3★ — нічого цікавого"
    const stars = "★".repeat(char.raryti)
    return `${stars} ${char.name} — ${char.standart ? "стандартний" : "банерний"}`
}

/** Скільки чого випало за серію крутів. */
export const summarize = (pulls: (Character | undefined)[]): string => {
    const five = pulls.filter(char => char?.raryti === 5).length
    const four = pulls.filter(char => char?.raryti === 4).length
    return `Усього ${pulls.length} крутів: 5★ — ${five}, 4★ — ${four}, решта — порожні`
}
