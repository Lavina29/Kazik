/* Кладе браузерний збірник Appwrite у public/vendor/.
   Це готовий самодостатній IIFE-файл із пакета appwrite — бандлер не потрібен. */

import { copyFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const FILES = [
  ['node_modules/appwrite/dist/iife/sdk.js', 'public/vendor/appwrite.js'],
]

mkdirSync(resolve(ROOT, 'public/vendor'), { recursive: true })
for (const [from, to] of FILES) {
  copyFileSync(resolve(ROOT, from), resolve(ROOT, to))
  console.log(`${from} -> ${to}`)
}
