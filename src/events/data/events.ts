/* Склад івентів — лише дані. Щоб додати режим гри, правимо тільки цей файл.

   Кожен івент — це обмін: щось стає щедрішим, щось скупішим. Числа
   перевизначають базові (див. DEFAULT_RATES у src/gacha/core.ts).
   Додати дати — schedule: { from: '2027-01-01', to: '2027-01-14' }. */

import type { GameEvent } from '../types.js'

/** Режим, у якому гра живе за замовчуванням. */
export const DEFAULT_EVENT_ID = 'classic'

export const eventCatalog: GameEvent[] = [
  {
    id: 'classic',
    title: 'Звичайний день у Понівілі',
    emoji: '🌤',
    tagline: 'Нічого не прискорено й нічого не ослаблено — гра як є.',
    rules: {},
  },
  {
    id: 'cider',
    title: 'Ярмарок сидру',
    emoji: '🍎',
    tagline: 'Бітси течуть рікою, зате зірки цього тижня бережуть себе.',
    rules: {
      bitsMultiplier: 3,
      banner: { initial_chance_5: 0.4, soft_pity_5: 80, hard_pity_5: 110 },
    },
  },
  {
    id: 'starfall',
    title: 'Зорепад над Кантерлотом',
    emoji: '✨',
    tagline: 'П’ятизірки падають удвічі частіше, та клікер у ці ночі лінується.',
    rules: {
      bitsMultiplier: 0.5,
      banner: { initial_chance_5: 1.2, soft_pity_5: 60, hard_pity_5: 75 },
    },
  },
  {
    id: 'luna',
    title: 'Нічна варта Луни',
    emoji: '🌙',
    tagline: 'Чотиризірки — майже щовартові, а от п’ятизірку доведеться чекати.',
    rules: {
      banner: { initial_chance_5: 0.4, initial_chance_4: 8, hard_pity_4: 6 },
    },
  },
]
