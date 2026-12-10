/* Переклад старих даних на постійні id поні.

   Поні тепер зберігаються за id (Pony.id), а ім'я — лише підпис. Але в
   збереженнях, історії круток і на полі локацій уже лежать старі імена:
   спершу перші робочі імена складу, потім — теперішні. Цей файл — єдине
   місце, де вони перетворюються на id. Нові дані сюди не потрапляють,
   тож таблиця більше не росте: достатньо того, що колись було записано.

   Те саме з вузлами древа: ульта й пасивки поні мали id виду `artem.ult`,
   а тепер — `honey.ult`. Міняється лише частина до крапки. */

import { Pony } from './pony.js'
import { materialCatalog } from '../materials/catalog.js'
import { STARTER_PONY_ID } from './roster.js' // заразом реєструє поні в Pony.all

/** Перші імена складу -> постійні id. */
export const LEGACY_PONY_NAMES: Record<string, string> = {
  'Mari': 'fallenstar',
  'Artem': 'honey',
  'German': 'ribbon',
  'Mykola': 'frosty',
  'Mykyta': 'candy',
  'Tyhin': 'feather',
  'Georgiy': 'berry',
  'Misha': 'velvet',
}

/** Старі початки id вузлів древа -> теперішні (вони ж id поні). */
const LEGACY_SKILL_PREFIXES: Record<string, string> = {
  mari: 'fallenstar',
  artem: 'honey',
  german: 'ribbon',
  mykola: 'frosty',
  mykyta: 'candy',
  tyhin: 'feather',
  georgiy: 'berry',
  misha: 'velvet',
}

/**
 * Рядок зі збереження -> id поні. Приймає і сам id (нові дані), і будь-яке
 * ім'я, яке поні колись мала. Невідоме лишаємо як є: краще показати гравцю
 * незрозумілий рядок, ніж тихо стерти його здобуток.
 */
export function ponyIdOf(value: string): string {
  // Безкласова «Поняшка» була до того, як новачкам стали видавати справжню поні.
  if (value === 'Поняшка' || value === 'ponyashka') return STARTER_PONY_ID
  if (Pony.findById(value)) return value
  const byName = Pony.findByName(value)
  if (byName) return byName.id
  return LEGACY_PONY_NAMES[value] ?? value
}

/** Те саме для записів історії: там 3★ — це матеріал, а не поні. */
export function pullIdOf(value: string, rarity: number): string {
  if (rarity !== 3) return ponyIdOf(value)
  if (materialCatalog.some(material => material.id === value)) return value
  return materialCatalog.find(material => material.name === value)?.id ?? value
}

/** id вузла древа зі збереження -> теперішній id. */
export function skillIdOf(id: string): string {
  const dot = id.indexOf('.')
  if (dot <= 0) return id
  const prefix = LEGACY_SKILL_PREFIXES[id.slice(0, dot)]
  return prefix ? prefix + id.slice(dot) : id
}

/** Як цю поні звали раніше — щоб підписати рядок колекції. */
export function formerNames(id: string): string[] {
  return Object.keys(LEGACY_PONY_NAMES).filter(name => LEGACY_PONY_NAMES[name] === id)
}
