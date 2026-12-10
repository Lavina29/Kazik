/* Дані: локації. Щоб додати нову, дописується один об'єкт у цей масив.

   Кожна локація має власну форму поля й власні баффи для особливих поні.
   Ці баффи додаються до звичайного баффу поні, коли вона стоїть саме тут.

   Назви локацій узято з Equestria / Ponyville та інших місць світу
   My Little Pony: Friendship Is Magic. Одна поні може бути особливою
   на кількох локаціях, але стояти вона може лише на одній — вибір за гравцем.

   Розмітка поля — у types.ts (LocationDef.layout). */

import type { LocationDef } from '../types.js'

export const locations: readonly LocationDef[] = [
  {
    id: 'ponyville',
    name: 'Понівіль',
    icon: '🏡',
    blurb: 'Тихе містечко, з якого все почалося.',
    accent: '#ff6ec7',
    image: 'img/locations/ponyville.jpg',
    point: { x: 35.5, y: 50.8 },
    layout: [
      '##X###',
      '#*####',
      '####*#',
      '###X##',
      '#*####',
      'X####*',
    ],
    perks: [
      { pony: 'honey', bonuses: { secondPercent: 0.10 }, note: 'Рідні грядки: пекарні Понівіля працюють краще.' },
      { pony: 'velvet', bonuses: { perSecond: 20 }, note: 'Квіткові клумби тягнуться через усе місто.' },
    ],
  },
  {
    id: 'canterlot',
    name: 'Кантерлот',
    icon: '🏰',
    blurb: 'Столиця під білими шпилями — край магів і придворних.',
    accent: '#b266ff',
    image: 'img/locations/canterlot.jpg',
    point: { x: 40.4, y: 43.0 },
    layout: [
      '#*###',
      '####X',
      'X###*',
      '#####',
      '##X##',
      '*####',
      '###X#',
    ],
    perks: [
      { pony: 'fallenstar', bonuses: { allPercent: 0.08 }, note: 'Королівська магія підсилює кожен бітс.' },
      { pony: 'candy', bonuses: { sparkLuck: 0.10, energyPerClick: 1 }, note: 'Придворна школа магії — учениця ловить Іскри на льоту.' },
    ],
  },
  {
    id: 'cloudsdale',
    name: 'Клаудсдейл',
    icon: '☁️',
    blurb: 'Місто на хмарах — тільки для пегасів.',
    accent: '#4fc3ff',
    image: 'img/locations/cloudsdale.jpg',
    point: { x: 32.9, y: 31.5 },
    layout: [
      '#*###X',
      '######',
      'X##*##',
      '######',
      '##X##*',
    ],
    perks: [
      { pony: 'ribbon', bonuses: { critChance: 0.06, critPower: 0.30 }, note: 'Швидкісні перегони: кожен клік — як звуковий бар\'єр.' },
      { pony: 'berry', bonuses: { hoofPercent: 0.08 }, note: 'Хмарний патруль знає всі течії.' },
      { pony: 'frosty', bonuses: { perHoof: 12 }, note: 'Вітер у гриві додає копитам швидкості.' },
    ],
  },
  {
    id: 'sweet-apple-acres',
    name: 'Світ Епл Акрс',
    icon: '🍎',
    blurb: 'Яблучна ферма: врожай, комора, лавка під яблунею.',
    accent: '#ff9a3c',
    image: 'img/locations/sweet-apple-acres.png',
    point: { x: 24.5, y: 57.8 },
    layout: [
      '#*###',
      '##X##',
      '#####',
      '#X*##',
      '#####',
    ],
    perks: [
      { pony: 'feather', bonuses: { boostTimePercent: 0.15, perSecond: 10 }, note: 'Тиха мелодія розтягує дію бустів.' },
      { pony: 'honey', bonuses: { perSecond: 30 }, note: 'Великий медозбір — її стихія.' },
    ],
  },
  {
    id: 'everfree-forest',
    name: 'Вічнодикий ліс',
    icon: '🌲',
    blurb: 'Хащі, де магія росте сама — і не завжди слухняна.',
    accent: '#3fb8a0',
    image: 'img/locations/everfree-forest.png',
    point: { x: 39.5, y: 63.2 },
    layout: [
      'X#*#X#',
      '######',
      '#X##*#',
      '##X###',
      '*###X#',
      '#X####',
    ],
    perks: [
      { pony: 'fallenstar', bonuses: { ultSeconds: 4 }, note: 'Дика магія продовжує її ульту.' },
      { pony: 'candy', bonuses: { ultPowerPercent: 0.15 }, note: 'Серед хащ фокус ловиться легше.' },
      { pony: 'velvet', bonuses: { energyPerClick: 1 }, note: 'Лісове багаття гріє — і заряджає.' },
    ],
  },
  {
    // Розмітка — із референса: п'ять стовпчиків, вісім рядків.
    id: 'crystal-empire',
    name: 'Кришталева Імперія',
    icon: '💎',
    blurb: 'Північна імперія, що сяє сама собою.',
    accent: '#5be3d1',
    image: 'img/locations/crystal-empire.png',
    point: { x: 40.0, y: 18.4 },
    layout: [
      '##X##',
      '#*###',
      '####*',
      'X###X',
      '####*',
      '*X###',
      '#####',
      '###**',
    ],
    perks: [
      { pony: 'fallenstar', bonuses: { allPercent: 0.06, ultPowerPercent: 0.10 }, note: 'Кришталеве серце підсилює будь-яку магію.' },
      { pony: 'ribbon', bonuses: { critPower: 0.40 }, note: 'Крижане повітря робить удар різкішим.' },
      { pony: 'feather', bonuses: { secondPercent: 0.10 }, note: 'Пісня за роботою гріє навіть на північних вітрах.' },
    ],
  },
]

export const findLocation = (id: string): LocationDef | undefined =>
  locations.find(location => location.id === id)
