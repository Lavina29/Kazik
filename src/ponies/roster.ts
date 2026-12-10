/* Склад банера й водночас — контракт кожної поні.
   Щоб додати персонажа, правимо тільки цей файл: id, ім'я, клас (EarthPony /
   Pegasus / Unicorn), рідкість, банерність і власні навички — ульту та пасивки.
   Древо персонажа збереться з них само (див. trees.ts: personalBranch).

   Перший аргумент — постійний id. Саме він їде у збереження, історію круток,
   на поле локацій і у вузли древа («honey» -> «honey.ult»), тому міняти його
   не можна ніколи. Ім'я — лише підпис: перейменування нічого не ламає.
   Старі імена, які встигли потрапити в чиїсь дані, перекладає legacy.ts.

   Арт поні шукається за іменем: «Velvet Rose» -> public/img/ponies/velvet-rose.png
   (див. src/gacha-screen/reveal.ts). Немає файла — заставка покаже значок класу.

   Порядок навичок у древі: спершу ульта, далі пасивки — одна за одною.
   Платять за них матеріалом прокачки (`currency: 'material'`) — тим, що
   падає з банера на 3★. Матеріал потрібен «свій»: клас і рідкість поні;
   який саме, підставляє древо (src/ponies/trees.ts). Рідкісного матеріалу
   5★ падає менше, тому в п'ятизіркових поні числа менші. */

import { EarthPony, Pegasus, Unicorn } from './kinds.js'
import type { Pony } from './pony.js'

/**
 * Подарунок новачкові: цією поні грають із самого початку, ще до першої
 * крутки. Беремо 4★ — щоб було з ким почати, але щоб банер лишався цікавим.
 * На знижку новачка це не впливає: вона тримається, поки нікого не вибито.
 */
export const STARTER_PONY_ID = 'berry'

export const roster: Pony[] = [
  new Unicorn('fallenstar', 'Fallenstar', 5, false, {
    ultimate: {
      id: 'fallenstar.ult',
      name: 'Зоряний шторм',
      energyCost: 60,
      durationSec: 20,
      cost: { currency: 'material', amount: 6 },
      bonuses: { allPercent: 1.5 },
      note: 'Небо над Понівілем гасне, і бітси сиплються зорепадом.',
    },
    passives: [
      { id: 'fallenstar.aura', name: 'Світло полеглої зорі', cost: { currency: 'material', amount: 3 }, bonuses: { allPercent: 0.06 } },
      { id: 'fallenstar.weave', name: 'Друге дихання магії', cost: { currency: 'material', amount: 12 }, bonuses: { sparkLuck: 0.12, ultPowerPercent: 0.20 } },
    ],
  }),

  new EarthPony('honey', 'Honey Drizzle', 5, true, {
    ultimate: {
      id: 'honey.ult',
      name: 'Великий медозбір',
      energyCost: 60,
      durationSec: 25,
      cost: { currency: 'material', amount: 6 },
      bonuses: { secondPercent: 1.8, perSecond: 60 },
      note: 'Вулики віддають усе за раз — пекарні працюють без упину.',
    },
    passives: [
      { id: 'honey.hooves', name: 'Робочі копита', cost: { currency: 'material', amount: 3 }, bonuses: { perSecond: 12 } },
      { id: 'honey.patience', name: 'Терпіння пасічниці', cost: { currency: 'material', amount: 12 }, bonuses: { secondPercent: 0.12, boostTimePercent: 0.15 } },
    ],
  }),

  new Pegasus('ribbon', 'Ribbon Star', 5, true, {
    ultimate: {
      id: 'ribbon.ult',
      name: 'Зоряний ривок',
      energyCost: 55,
      durationSec: 15,
      cost: { currency: 'material', amount: 6 },
      bonuses: { hoofPercent: 2.0, critChance: 0.25 },
      note: 'Коротко, гучно й дуже прибутково — якщо встигаєш клікати.',
    },
    passives: [
      { id: 'ribbon.dash', name: 'Легкий розгін', cost: { currency: 'material', amount: 3 }, bonuses: { hoofPercent: 0.08 } },
      { id: 'ribbon.wingman', name: 'Крило до крила', cost: { currency: 'material', amount: 12 }, bonuses: { critChance: 0.08, critPower: 0.40 } },
    ],
  }),

  new Pegasus('frosty', 'Frosty Gleam', 4, false, {
    ultimate: {
      id: 'frosty.ult',
      name: 'Вітер у гриві',
      energyCost: 45,
      durationSec: 15,
      cost: { currency: 'material', amount: 18 },
      bonuses: { hoofPercent: 1.0 },
    },
    passives: [
      { id: 'frosty.quick', name: 'Швидкі копита', cost: { currency: 'material', amount: 9 }, bonuses: { perHoof: 8 } },
      { id: 'frosty.chase', name: 'Погоня за хмарою', cost: { currency: 'material', amount: 36 }, bonuses: { critChance: 0.05, hoofPercent: 0.05 } },
    ],
  }),

  new Unicorn('candy', 'Candy Cloud', 4, false, {
    ultimate: {
      id: 'candy.ult',
      name: 'Іскрометний фокус',
      energyCost: 50,
      durationSec: 18,
      cost: { currency: 'material', amount: 18 },
      bonuses: { allPercent: 0.8, sparkLuck: 0.25 },
    },
    passives: [
      { id: 'candy.cloudlet', name: 'Солодка хмарка', cost: { currency: 'material', amount: 9 }, bonuses: { allPercent: 0.03 } },
      { id: 'candy.lace', name: 'Тонке плетиво', cost: { currency: 'material', amount: 36 }, bonuses: { energyPerClick: 1 } },
    ],
  }),

  new EarthPony('feather', 'Feather Song', 4, true, {
    ultimate: {
      id: 'feather.ult',
      name: 'Пісня за роботою',
      energyCost: 50,
      durationSec: 20,
      cost: { currency: 'material', amount: 18 },
      bonuses: { secondPercent: 1.1, perSecond: 25 },
    },
    passives: [
      { id: 'feather.notes', name: 'Нотний зошит', cost: { currency: 'material', amount: 9 }, bonuses: { perSecond: 6 } },
      { id: 'feather.calm', name: 'Тиха мелодія', cost: { currency: 'material', amount: 36 }, bonuses: { boostTimePercent: 0.20 } },
    ],
  }),

  new Pegasus('berry', 'Berry Braid', 4, true, {
    ultimate: {
      id: 'berry.ult',
      name: 'Патруль хмар',
      energyCost: 45,
      durationSec: 15,
      cost: { currency: 'material', amount: 18 },
      bonuses: { hoofPercent: 0.9, critChance: 0.10 },
    },
    passives: [
      { id: 'berry.flap', name: 'Різкий змах', cost: { currency: 'material', amount: 9 }, bonuses: { perHoof: 6 } },
      { id: 'berry.trail', name: 'Вітряний слід', cost: { currency: 'material', amount: 36 }, bonuses: { critPower: 0.30 } },
    ],
  }),

  new EarthPony('velvet', 'Velvet Rose', 4, true, {
    ultimate: {
      id: 'velvet.ult',
      name: 'Розквіт саду',
      energyCost: 55,
      durationSec: 22,
      cost: { currency: 'material', amount: 18 },
      bonuses: { perSecond: 40, allPercent: 0.5 },
    },
    passives: [
      { id: 'velvet.petals', name: 'Пелюстки на світанку', cost: { currency: 'material', amount: 9 }, bonuses: { perSecond: 5, perHoof: 3 } },
      { id: 'velvet.cosy', name: 'Оксамитовий спокій', cost: { currency: 'material', amount: 36 }, bonuses: { allPercent: 0.04 } },
    ],
  }),
]
