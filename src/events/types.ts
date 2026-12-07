/* Опис івенту: лише дані. Ні DOM, ні сховища, ні випадковості. */

import type { PullRates } from '../gacha/core.js'

/** Як івент змінює правила. Чого тут немає — лишається базовим. */
export interface EventRules {
  /** множник бітсів у клікері; 1 або порожньо — без змін */
  bitsMultiplier?: number
  /** перевизначення шансів банера */
  banner?: Partial<PullRates>
}

/** Коли івент іде. Без дат — постійний режим. */
export interface EventSchedule {
  /** ISO-дата початку: до неї івент показується як «скоро» */
  from?: string
  /** ISO-дата кінця: після неї івент завершений */
  to?: string
}

export interface GameEvent {
  id: string
  title: string
  emoji: string
  /** один рядок про настрій івенту */
  tagline: string
  rules: EventRules
  schedule?: EventSchedule
}

export type EventStatus = 'soon' | 'running' | 'ended'
