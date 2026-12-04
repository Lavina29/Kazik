/* Каталог бустів — лише дані. Ціну рахує game/PonyClicker.ts (boostPrice). */

import type { Boost } from '../types.js'

/** Одночасно діє лише один буст. Усередині групи — від меншого приросту до більшого. */
export const ponyBoostCatalog: Boost[] = [
  // За бітси: 1, 2, 5% на 1, 2, 5 хв
  { id: 'appleCider',     group: 'bits',   name: 'Яблучний сидр',      bonus: 0.01,  durationSec: 60,  currency: 'bits',   priceRatio: 0.6, minCost: 20  },
  { id: 'partyCake',      group: 'bits',   name: 'Святковий кекс',     bonus: 0.02,  durationSec: 120, currency: 'bits',   priceRatio: 0.7, minCost: 60  },
  { id: 'ponyvilleParty', group: 'bits',   name: 'Вечірка в Понівілі', bonus: 0.05,  durationSec: 300, currency: 'bits',   priceRatio: 0.8, minCost: 200 },
  // За Іскри: 7,5 / 10 / 15% на 2 / 5 / 10 хв
  { id: 'starryNight',     group: 'sparks', name: 'Зоряна ніч',      bonus: 0.075, durationSec: 120, currency: 'sparks', priceRatio: 1.5, minCost: 2 },
  { id: 'rainbowBreeze',   group: 'sparks', name: 'Райдужний бриз',  bonus: 0.10,  durationSec: 300, currency: 'sparks', priceRatio: 2.0, minCost: 4 },
  { id: 'friendshipFeast', group: 'sparks', name: 'Бенкет дружби',   bonus: 0.15,  durationSec: 600, currency: 'sparks', priceRatio: 2.5, minCost: 8 },
  // Вибухові пироги: дуже короткі, дуже сильні, дуже дорогі (в Іскрах)
  { id: 'smallBlastPie',  group: 'blast',  name: 'Малий вибуховий пиріг',   bonus: 0.25, durationSec: 30, currency: 'sparks', priceRatio: 4, minCost: 10 },
  { id: 'blastPie',       group: 'blast',  name: 'Вибуховий пиріг',         bonus: 0.35, durationSec: 45, currency: 'sparks', priceRatio: 5, minCost: 20 },
  { id: 'grandBlastPie',  group: 'blast',  name: 'Великий вибуховий пиріг', bonus: 0.50, durationSec: 60, currency: 'sparks', priceRatio: 6, minCost: 35 },
]
