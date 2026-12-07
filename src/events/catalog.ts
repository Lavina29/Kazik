/* Що відомо про івент: знайти за id, чи він зараз іде, що саме змінює.
   Чисті функції — без DOM і сховища, тому легко перевіряються тестами. */

import { DEFAULT_RATES, type PullRates } from '../gacha/core.js'
import { DEFAULT_EVENT_ID, eventCatalog } from './data/events.js'
import type { EventStatus, GameEvent } from './types.js'

/** Звичайний режим: те, з чим гра працює, коли нічого не вибрано. */
export function defaultEvent(catalog: GameEvent[] = eventCatalog): GameEvent {
  const found = catalog.find(event => event.id === DEFAULT_EVENT_ID)
  if (!found) throw new Error('У списку івентів немає режиму ' + DEFAULT_EVENT_ID)
  return found
}

/** Івент за id. Невідомий або порожній id — звичайний режим. */
export function resolveEvent(id: string | null | undefined, catalog: GameEvent[] = eventCatalog): GameEvent {
  return catalog.find(event => event.id === id) ?? defaultEvent(catalog)
}

/** Івент ще не почався, іде або вже завершився. */
export function eventStatus(event: GameEvent, now: number = Date.now()): EventStatus {
  const from = parseDate(event.schedule?.from)
  const to = parseDate(event.schedule?.to)
  if (from !== null && now < from) return 'soon'
  if (to !== null && now > to) return 'ended'
  return 'running'
}

/** Чи можна вибрати цей режим просто зараз. */
export function isPlayable(event: GameEvent, now: number = Date.now()): boolean {
  return eventStatus(event, now) === 'running'
}

/** Підстраховка: івент, що вже завершився, мовчки замінюємо звичайним. */
export function playableOrDefault(event: GameEvent, now: number = Date.now(), catalog: GameEvent[] = eventCatalog): GameEvent {
  return isPlayable(event, now) ? event : defaultEvent(catalog)
}

/** Множник бітсів івенту. Сміття в даних не ламає гру — буде 1. */
export function bitsMultiplier(event: GameEvent): number {
  const value = Number(event.rules.bitsMultiplier)
  return Number.isFinite(value) && value > 0 ? value : 1
}

/** Повні налаштування банера для івенту: базові + перевизначені. */
export function bannerRates(event: GameEvent): PullRates {
  return { ...DEFAULT_RATES, ...event.rules.banner }
}

function parseDate(value: string | undefined): number | null {
  if (!value) return null
  const time = Date.parse(value)
  return Number.isNaN(time) ? null : time
}
