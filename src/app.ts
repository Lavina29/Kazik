/* Демо-запуск казіка в консолі: крутимо банер, зберігаємо історію
   й показуємо колекцію. Логіка живе в src/gacha та src/history. */

import type { Character } from "./gacha/char.js"
import { drop } from "./gacha/baner.js"
import { Pull } from "./gacha/core.js"
import { formatPull, summarize } from "./gacha/report.js"
import { buildCollection, historyStats, recordPulls } from "./history/collection.js"
import { createFileStore, DEFAULT_HISTORY_FILE } from "./history/fileStore.js"
import { formatCollection } from "./history/report.js"

const PULL_COUNT = 100

const banerChar = new Pull()
const store = createFileStore()
const results: (Character | undefined)[] = []

for (let i = 0; i < PULL_COUNT; i++) {
    const char = drop(banerChar)
    results.push(char)
    console.log(formatPull(char))
}

recordPulls(store, results)

console.log('\n' + summarize(results))

const records = store.load()
console.log('\n' + formatCollection(buildCollection(records), historyStats(records)))
console.log(`\nІсторія збережена: ${DEFAULT_HISTORY_FILE}`)
