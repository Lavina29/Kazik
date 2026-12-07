/* Склад банера й водночас — контракт кожної поні.
   Щоб додати персонажа, правимо тільки цей файл: клас (EarthPony / Pegasus /
   Unicorn), рідкість, банерність і власні навички — ульту та пасивки.
   Древо персонажа збереться з них само (див. trees.ts: personalBranch).

   Порядок навичок у древі: спершу ульта, далі пасивки — одна за одною.
   Ціни: 5★ дорожчі й сильніші за 4★. */

import { EarthPony, Pegasus, Unicorn } from './kinds.js'
import type { Pony } from './pony.js'

export const roster: Pony[] = [
  new Unicorn('Mari', 5, false, {
    ultimate: {
      id: 'mari.ult',
      name: 'Зоряний шторм',
      energyCost: 60,
      durationSec: 20,
      cost: { currency: 'sparks', amount: 25 },
      bonuses: { allPercent: 1.5 },
      note: 'Небо над Понівілем гасне, і бітси сиплються зорепадом.',
    },
    passives: [
      { id: 'mari.aura', name: 'Аура наставниці', cost: { currency: 'sparks', amount: 12 }, bonuses: { allPercent: 0.06 } },
      { id: 'mari.weave', name: 'Друге дихання магії', cost: { currency: 'sparks', amount: 55 }, bonuses: { sparkLuck: 0.12, ultPowerPercent: 0.20 } },
    ],
  }),

  new EarthPony('Artem', 5, true, {
    ultimate: {
      id: 'artem.ult',
      name: 'Яблучні жнива',
      energyCost: 60,
      durationSec: 25,
      cost: { currency: 'sparks', amount: 25 },
      bonuses: { secondPercent: 1.8, perSecond: 60 },
      note: 'Сад віддає все за раз — пекарні працюють без упину.',
    },
    passives: [
      { id: 'artem.hooves', name: 'Робочі копита', cost: { currency: 'sparks', amount: 12 }, bonuses: { perSecond: 12 } },
      { id: 'artem.stamina', name: 'Витривалість орача', cost: { currency: 'sparks', amount: 55 }, bonuses: { secondPercent: 0.12, boostTimePercent: 0.15 } },
    ],
  }),

  new Pegasus('German', 5, true, {
    ultimate: {
      id: 'german.ult',
      name: 'Звуковий вибух',
      energyCost: 55,
      durationSec: 15,
      cost: { currency: 'sparks', amount: 25 },
      bonuses: { hoofPercent: 2.0, critChance: 0.25 },
      note: 'Коротко, гучно й дуже прибутково — якщо встигаєш клікати.',
    },
    passives: [
      { id: 'german.dash', name: 'Легкий розгін', cost: { currency: 'sparks', amount: 12 }, bonuses: { hoofPercent: 0.08 } },
      { id: 'german.wingman', name: 'Крило до крила', cost: { currency: 'sparks', amount: 55 }, bonuses: { critChance: 0.08, critPower: 0.40 } },
    ],
  }),

  new Pegasus('Mykola', 4, false, {
    ultimate: {
      id: 'mykola.ult',
      name: 'Вітер у гриві',
      energyCost: 45,
      durationSec: 15,
      cost: { currency: 'sparks', amount: 16 },
      bonuses: { hoofPercent: 1.0 },
    },
    passives: [
      { id: 'mykola.quick', name: 'Швидкі копита', cost: { currency: 'sparks', amount: 8 }, bonuses: { perHoof: 8 } },
      { id: 'mykola.chase', name: 'Погоня за хмарою', cost: { currency: 'sparks', amount: 35 }, bonuses: { critChance: 0.05, hoofPercent: 0.05 } },
    ],
  }),

  new Unicorn('Mykyta', 4, false, {
    ultimate: {
      id: 'mykyta.ult',
      name: 'Іскрометний фокус',
      energyCost: 50,
      durationSec: 18,
      cost: { currency: 'sparks', amount: 16 },
      bonuses: { allPercent: 0.8, sparkLuck: 0.25 },
    },
    passives: [
      { id: 'mykyta.thirst', name: 'Учнівська жага', cost: { currency: 'sparks', amount: 8 }, bonuses: { allPercent: 0.03 } },
      { id: 'mykyta.lace', name: 'Тонке плетиво', cost: { currency: 'sparks', amount: 35 }, bonuses: { energyPerClick: 1 } },
    ],
  }),

  new EarthPony('Tyhin', 4, true, {
    ultimate: {
      id: 'tyhin.ult',
      name: 'Міцна спина',
      energyCost: 50,
      durationSec: 20,
      cost: { currency: 'sparks', amount: 16 },
      bonuses: { secondPercent: 1.1, perSecond: 25 },
    },
    passives: [
      { id: 'tyhin.pantry', name: 'Запаси комори', cost: { currency: 'sparks', amount: 8 }, bonuses: { perSecond: 6 } },
      { id: 'tyhin.calm', name: 'Спокій землі', cost: { currency: 'sparks', amount: 35 }, bonuses: { boostTimePercent: 0.20 } },
    ],
  }),

  new Pegasus('Georgiy', 4, true, {
    ultimate: {
      id: 'georgiy.ult',
      name: 'Патруль хмар',
      energyCost: 45,
      durationSec: 15,
      cost: { currency: 'sparks', amount: 16 },
      bonuses: { hoofPercent: 0.9, critChance: 0.10 },
    },
    passives: [
      { id: 'georgiy.flap', name: 'Різкий змах', cost: { currency: 'sparks', amount: 8 }, bonuses: { perHoof: 6 } },
      { id: 'georgiy.trail', name: 'Вітряний слід', cost: { currency: 'sparks', amount: 35 }, bonuses: { critPower: 0.30 } },
    ],
  }),

  new EarthPony('Misha', 4, true, {
    ultimate: {
      id: 'misha.ult',
      name: 'Тепла піч',
      energyCost: 55,
      durationSec: 22,
      cost: { currency: 'sparks', amount: 16 },
      bonuses: { perSecond: 40, allPercent: 0.5 },
    },
    passives: [
      { id: 'misha.cookies', name: 'Печиво на ранок', cost: { currency: 'sparks', amount: 8 }, bonuses: { perSecond: 5, perHoof: 3 } },
      { id: 'misha.cosy', name: 'Домашній затишок', cost: { currency: 'sparks', amount: 35 }, bonuses: { allPercent: 0.04 } },
    ],
  }),
]
