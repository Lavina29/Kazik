/* Каталог покращень — лише дані. Правила, що з ними робити, живуть у game/PonyClicker.ts */

import type { Upgrade } from '../types.js'

/** Опис покращення без зв'язку з ланцюжком — previousId проставляється нижче. */
type UpgradeDefinition = Omit<Upgrade, 'previousId'>

/** Кожне наступне покращення в розділі залежить від попереднього. */
const chain = (items: UpgradeDefinition[]): Upgrade[] =>
  items.map((upgrade, index) => ({
    ...upgrade,
    previousId: index > 0 ? items[index - 1].id : null,
  }))

/** Активні: додають бітси за клік. */
export const hoofUpgrades = chain([
  { id: 'luckyHorseshoe', name: 'Підкова на щастя',  desc: '+1 бітс за клік',       currency: 'bits', kind: 'hoof', value: 1,    baseCost: 15,       growth: 1.15 },
  { id: 'hornPolish',     name: 'Полірований ріг',   desc: '+5 бітсів за клік',     currency: 'bits', kind: 'hoof', value: 5,    baseCost: 250,      growth: 1.16 },
  { id: 'rainbowWings',   name: 'Райдужні крила',    desc: '+25 бітсів за клік',    currency: 'bits', kind: 'hoof', value: 25,   baseCost: 3000,     growth: 1.17 },
  { id: 'wizardSaddle',   name: 'Сідло чарівника',   desc: '+120 бітсів за клік',   currency: 'bits', kind: 'hoof', value: 120,  baseCost: 40000,    growth: 1.18 },
  { id: 'crystalHeart',   name: 'Кришталеве серце',  desc: '+600 бітсів за клік',   currency: 'bits', kind: 'hoof', value: 600,  baseCost: 600000,   growth: 1.19 },
  { id: 'princessCrown',  name: 'Корона принцеси',   desc: '+4 000 бітсів за клік', currency: 'bits', kind: 'hoof', value: 4000, baseCost: 10000000, growth: 1.20 },
])

/** Пасивні: додають цілі бітси раз на секунду. */
export const bakeryUpgrades = chain([
  { id: 'appleOrchard',   name: 'Яблучний садок',          desc: '+1 бітс щосекунди',         currency: 'bits', kind: 'bakery', value: 1,      baseCost: 60,        growth: 1.15 },
  { id: 'sugarBakery',    name: 'Пекарня Цукрового Кутка', desc: '+8 бітсів щосекунди',       currency: 'bits', kind: 'bakery', value: 8,      baseCost: 700,       growth: 1.15 },
  { id: 'cloudFactory',   name: 'Хмарна фабрика',          desc: '+40 бітсів щосекунди',      currency: 'bits', kind: 'bakery', value: 40,     baseCost: 5000,      growth: 1.15 },
  { id: 'rainbowFactory', name: 'Райдужна фабрика',        desc: '+250 бітсів щосекунди',     currency: 'bits', kind: 'bakery', value: 250,    baseCost: 40000,     growth: 1.15 },
  { id: 'crystalMine',    name: 'Кришталева шахта',        desc: '+1 500 бітсів щосекунди',   currency: 'bits', kind: 'bakery', value: 1500,   baseCost: 300000,    growth: 1.15 },
  { id: 'dragonHoard',    name: 'Скарбниця дракона',       desc: '+9 000 бітсів щосекунди',   currency: 'bits', kind: 'bakery', value: 9000,   baseCost: 2500000,   growth: 1.15 },
  { id: 'starPortal',     name: 'Портал Зоряного Світла',  desc: '+50 000 бітсів щосекунди',  currency: 'bits', kind: 'bakery', value: 50000,  baseCost: 20000000,  growth: 1.15 },
  { id: 'equestriaVault', name: 'Скарбниця Еквестрії',     desc: '+300 000 бітсів щосекунди', currency: 'bits', kind: 'bakery', value: 300000, baseCost: 200000000, growth: 1.15 },
])

export const ponyUpgradeCatalog: Upgrade[] = [
  ...hoofUpgrades,
  ...bakeryUpgrades,
]
