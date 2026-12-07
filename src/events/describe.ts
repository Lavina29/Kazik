/* Людські пояснення до івенту. Рядки рахуються з самих правил, тому
   опис на сторінці не розійдеться з тим, що насправді діє в грі. */

import { DEFAULT_RATES, type PullRates } from '../gacha/core.js'
import { bitsMultiplier, eventStatus } from './catalog.js'
import type { EventStatus, GameEvent } from './types.js'

const round = (value: number): string => String(Math.round(value * 100) / 100)
const percent = (value: number): string => round(value) + '%'
const pulls = (value: number): string => round(value) + '-та крутка'
const times = (value: number): string => '×' + round(value)

interface RateHint {
  label: string
  format(value: number): string
}

/** Порядок тут задає порядок рядків на картці. */
const RATE_HINTS: Record<keyof PullRates, RateHint> = {
  initial_chance_5: { label: 'Базовий шанс 5★', format: percent },
  soft_pity_5: { label: 'М’який гарант 5★', format: pulls },
  hard_pity_5: { label: 'Гарант 5★', format: pulls },
  chance_step_5: { label: 'Крок шансу після м’якого гаранта', format: percent },
  initial_chance_4: { label: 'Базовий шанс 4★', format: percent },
  hard_pity_4: { label: 'Гарант 4★', format: pulls },
}

const RATE_ORDER = Object.keys(RATE_HINTS) as (keyof PullRates)[]

/** Чим цей режим відрізняється від звичайного. Порожнього списку не буває. */
export function describeEvent(event: GameEvent): string[] {
  const lines: string[] = []

  const multiplier = bitsMultiplier(event)
  if (multiplier !== 1) lines.push('Бітси в клікері: ' + times(multiplier))

  const banner = event.rules.banner ?? {}
  for (const key of RATE_ORDER) {
    const value = banner[key]
    if (value === undefined || value === DEFAULT_RATES[key]) continue
    const hint = RATE_HINTS[key]
    lines.push(hint.label + ': ' + hint.format(value) + ' (зазвичай ' + hint.format(DEFAULT_RATES[key]) + ')')
  }

  if (!lines.length) lines.push('Правила без змін — класична гра')
  return lines
}

/** Короткий підпис стану — для значка на картці. */
export const STATUS_LABEL: Record<EventStatus, string> = {
  soon: 'Скоро',
  running: 'Іде',
  ended: 'Завершився',
}

/** Підпис про час івенту: «Постійний режим», «Почнеться 01.01», «Іде до 14.01». */
export function describeSchedule(event: GameEvent, now: number = Date.now()): string {
  const from = formatDate(event.schedule?.from)
  const to = formatDate(event.schedule?.to)
  if (!from && !to) return 'Постійний режим'

  switch (eventStatus(event, now)) {
    case 'soon': return from ? 'Почнеться ' + from : STATUS_LABEL.soon
    case 'ended': return to ? 'Завершився ' + to : STATUS_LABEL.ended
    default: return to ? 'Іде до ' + to : STATUS_LABEL.running
  }
}

function formatDate(value: string | undefined): string | null {
  if (!value) return null
  const time = Date.parse(value)
  if (Number.isNaN(time)) return null
  const date = new Date(time)
  return String(date.getDate()).padStart(2, '0') + '.' + String(date.getMonth() + 1).padStart(2, '0')
}
