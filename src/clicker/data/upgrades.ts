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

/** Поза ланцюжком: доступні одразу. */
const standalone = (items: UpgradeDefinition[]): Upgrade[] =>
  items.map(upgrade => ({ ...upgrade, previousId: null }))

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

/** Постійні бонуси за Іскри Дружби (одноразові), разом +15%. */
export const harmonyUpgrades = standalone([
  { id: 'elementHonesty',    name: 'Елемент Чесності',     desc: '+0,5% до всіх бітсів назавжди', currency: 'sparks', kind: 'harmony', value: 0.005, baseCost: 3,   growth: 1, maxOwned: 1 },
  { id: 'elementKindness',   name: 'Елемент Доброти',      desc: '+0,5% до всіх бітсів назавжди', currency: 'sparks', kind: 'harmony', value: 0.005, baseCost: 5,   growth: 1, maxOwned: 1 },
  { id: 'elementLaughter',   name: 'Елемент Сміху',        desc: '+1% до всіх бітсів назавжди',   currency: 'sparks', kind: 'harmony', value: 0.01,  baseCost: 8,   growth: 1, maxOwned: 1 },
  { id: 'elementGenerosity', name: 'Елемент Щедрості',     desc: '+1% до всіх бітсів назавжди',   currency: 'sparks', kind: 'harmony', value: 0.01,  baseCost: 12,  growth: 1, maxOwned: 1 },
  { id: 'elementLoyalty',    name: 'Елемент Вірності',     desc: '+1,5% до всіх бітсів назавжди', currency: 'sparks', kind: 'harmony', value: 0.015, baseCost: 18,  growth: 1, maxOwned: 1 },
  { id: 'elementMagic',      name: 'Елемент Магії',        desc: '+1,5% до всіх бітсів назавжди', currency: 'sparks', kind: 'harmony', value: 0.015, baseCost: 27,  growth: 1, maxOwned: 1 },
  { id: 'starAmulet',        name: 'Зоряний амулет',       desc: '+2% до всіх бітсів назавжди',   currency: 'sparks', kind: 'harmony', value: 0.02,  baseCost: 40,  growth: 1, maxOwned: 1 },
  { id: 'moonPendant',       name: 'Місячний кулон',       desc: '+2% до всіх бітсів назавжди',   currency: 'sparks', kind: 'harmony', value: 0.02,  baseCost: 60,  growth: 1, maxOwned: 1 },
  { id: 'sunCharm',          name: 'Сонячний оберіг',      desc: '+2,5% до всіх бітсів назавжди', currency: 'sparks', kind: 'harmony', value: 0.025, baseCost: 90,  growth: 1, maxOwned: 1 },
  { id: 'crystalTalisman',   name: 'Кришталевий талісман', desc: '+2,5% до всіх бітсів назавжди', currency: 'sparks', kind: 'harmony', value: 0.025, baseCost: 130, growth: 1, maxOwned: 1 },
])

export const ponyUpgradeCatalog: Upgrade[] = [
  ...hoofUpgrades,
  ...bakeryUpgrades,
  ...harmonyUpgrades,
]
