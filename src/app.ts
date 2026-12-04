/* Демо-запуск казіка в консолі: крутимо банер і друкуємо, що випало.
   Логіка живе в src/gacha, тут лише збірка докупи. */

import { Pull } from "./gacha/core.js"
import { drop } from "./gacha/baner.js"
import { formatPull, summarize } from "./gacha/report.js"
import type { Character } from "./gacha/char.js"

const PULL_COUNT = 100

const banerChar = new Pull()
const results: (Character | undefined)[] = []

for (let i = 0; i < PULL_COUNT; i++) {
    const char = drop(banerChar)
    results.push(char)
    console.log(formatPull(char))
}

console.log(summarize(results))
