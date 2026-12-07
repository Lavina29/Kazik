/* Склад банера й водночас — контракт кожної поні.
   Щоб додати персонажа, правимо тільки цей файл: клас (EarthPony / Pegasus /
   Unicorn), рідкість, банерність і власні навички — ульту та пасивки.
   Древо персонажа збереться з них само (див. trees.ts: personalBranch).

   Порядок навичок у древі: спершу ульта, далі пасивки — одна за одною.
   Платять за них матеріалом прокачки (`currency: 'material'`) — тим, що
   падає з банера на 3★. Матеріал потрібен «свій»: клас і рідкість поні;
   який саме, підставляє древо (src/ponies/trees.ts). Рідкісного матеріалу
   5★ падає менше, тому в п'ятизіркових поні числа менші. */

import { EarthPony, Pegasus, Unicorn } from './kinds.js'
import type { Pony } from './pony.js'

export const roster: Pony[] = [
  new Unicorn('Mari', 5, false, {
    ultimate: {
      id: 'mari.ult',
      name: 'Зоряний шторм',
      energyCost: 60,
      durationSec: 20,
      cost: { currency: 'material', amount: 6 },
      bonuses: { allPercent: 1.5 },
      note: 'Небо над Понівілем гасне, і бітси сиплються зорепадом.',
    },
    passives: [
      { id: 'mari.aura', name: 'Аура наставниці', cost: { currency: 'material', amount: 3 }, bonuses: { allPercent: 0.06 } },
      { id: 'mari.weave', name: 'Друге дихання магії', cost: { currency: 'material', amount: 12 }, bonuses: { sparkLuck: 0.12, ultPowerPercent: 0.20 } },
    ],
  }),

  new EarthPony('Artem', 5, true, {
    ultimate: {
      id: 'artem.ult',
      name: 'Яблучні жнива',
      energyCost: 60,
      durationSec: 25,
      cost: { currency: 'material', amount: 6 },
      bonuses: { secondPercent: 1.8, perSecond: 60 },
      note: 'Сад віддає все за раз — пекарні працюють без упину.',
    },
    passives: [
      { id: 'artem.hooves', name: 'Робочі копита', cost: { currency: 'material', amount: 3 }, bonuses: { perSecond: 12 } },
      { id: 'artem.stamina', name: 'Витривалість орача', cost: { currency: 'material', amount: 12 }, bonuses: { secondPercent: 0.12, boostTimePercent: 0.15 } },
    ],
  }),

  new Pegasus('German', 5, true, {
    ultimate: {
      id: 'german.ult',
      name: 'Звуковий вибух',
      energyCost: 55,
      durationSec: 15,
      cost: { currency: 'material', amount: 6 },
      bonuses: { hoofPercent: 2.0, critChance: 0.25 },
      note: 'Коротко, гучно й дуже прибутково — якщо встигаєш клікати.',
    },
    passives: [
      { id: 'german.dash', name: 'Легкий розгін', cost: { currency: 'material', amount: 3 }, bonuses: { hoofPercent: 0.08 } },
      { id: 'german.wingman', name: 'Крило до крила', cost: { currency: 'material', amount: 12 }, bonuses: { critChance: 0.08, critPower: 0.40 } },
    ],
  }),

  new Pegasus('Mykola', 4, false, {
    ultimate: {
      id: 'mykola.ult',
      name: 'Вітер у гриві',
      energyCost: 45,
      durationSec: 15,
      cost: { currency: 'material', amount: 18 },
      bonuses: { hoofPercent: 1.0 },
    },
    passives: [
      { id: 'mykola.quick', name: 'Швидкі копита', cost: { currency: 'material', amount: 9 }, bonuses: { perHoof: 8 } },
      { id: 'mykola.chase', name: 'Погоня за хмарою', cost: { currency: 'material', amount: 36 }, bonuses: { critChance: 0.05, hoofPercent: 0.05 } },
    ],
  }),

  new Unicorn('Mykyta', 4, false, {
    ultimate: {
      id: 'mykyta.ult',
      name: 'Іскрометний фокус',
      energyCost: 50,
      durationSec: 18,
      cost: { currency: 'material', amount: 18 },
      bonuses: { allPercent: 0.8, sparkLuck: 0.25 },
    },
    passives: [
      { id: 'mykyta.thirst', name: 'Учнівська жага', cost: { currency: 'material', amount: 9 }, bonuses: { allPercent: 0.03 } },
      { id: 'mykyta.lace', name: 'Тонке плетиво', cost: { currency: 'material', amount: 36 }, bonuses: { energyPerClick: 1 } },
    ],
  }),

  new EarthPony('Tyhin', 4, true, {
    ultimate: {
      id: 'tyhin.ult',
      name: 'Міцна спина',
      energyCost: 50,
      durationSec: 20,
      cost: { currency: 'material', amount: 18 },
      bonuses: { secondPercent: 1.1, perSecond: 25 },
    },
    passives: [
      { id: 'tyhin.pantry', name: 'Запаси комори', cost: { currency: 'material', amount: 9 }, bonuses: { perSecond: 6 } },
      { id: 'tyhin.calm', name: 'Спокій землі', cost: { currency: 'material', amount: 36 }, bonuses: { boostTimePercent: 0.20 } },
    ],
  }),

  new Pegasus('Georgiy', 4, true, {
    ultimate: {
      id: 'georgiy.ult',
      name: 'Патруль хмар',
      energyCost: 45,
      durationSec: 15,
      cost: { currency: 'material', amount: 18 },
      bonuses: { hoofPercent: 0.9, critChance: 0.10 },
    },
    passives: [
      { id: 'georgiy.flap', name: 'Різкий змах', cost: { currency: 'material', amount: 9 }, bonuses: { perHoof: 6 } },
      { id: 'georgiy.trail', name: 'Вітряний слід', cost: { currency: 'material', amount: 36 }, bonuses: { critPower: 0.30 } },
    ],
  }),

  new EarthPony('Misha', 4, true, {
    ultimate: {
      id: 'misha.ult',
      name: 'Тепла піч',
      energyCost: 55,
      durationSec: 22,
      cost: { currency: 'material', amount: 18 },
      bonuses: { perSecond: 40, allPercent: 0.5 },
    },
    passives: [
      { id: 'misha.cookies', name: 'Печиво на ранок', cost: { currency: 'material', amount: 9 }, bonuses: { perSecond: 5, perHoof: 3 } },
      { id: 'misha.cosy', name: 'Домашній затишок', cost: { currency: 'material', amount: 36 }, bonuses: { allPercent: 0.04 } },
    ],
  }),
]
