/* Дрібні анімації клікера: цифри, що злітають угору.
   За клік — одна цифра там, де натиснули; за пасивний дохід — одна цифра
   щосекунди збоку, щоб було видно, що пекарні працюють самі. */

import { FLOAT_TEXT_LIFETIME_MS, PASSIVE_FLOAT_LIFETIME_MS } from '../config.js'

const HORIZONTAL_SPREAD = 30
const OFFSET_X = 10
const OFFSET_Y = 20

/** Пасивні цифри тримаємо подалі від поні та кнопки ульти — по краях зони. */
const PASSIVE_SIDE_MARGIN = 0.08
const PASSIVE_SIDE_WIDTH = 0.18
const PASSIVE_TOP_MIN = 0.18
const PASSIVE_TOP_SPREAD = 0.42

/** Цифра там, де клікнули. */
export function showFloatText(zone: HTMLElement, event: MouseEvent, text: string, extraClass = ''): void {
  const rect = zone.getBoundingClientRect()
  const left = event.clientX - rect.left - OFFSET_X + (Math.random() * HORIZONTAL_SPREAD - HORIZONTAL_SPREAD / 2)
  const top = event.clientY - rect.top - OFFSET_Y
  spawn(zone, text, left, top, extraClass, FLOAT_TEXT_LIFETIME_MS)
}

/** Цифра пасивного доходу: випадково ліворуч або праворуч від поні. */
export function showPassiveText(zone: HTMLElement, text: string): void {
  const rect = zone.getBoundingClientRect()
  const onLeft = Math.random() < 0.5
  const side = (onLeft ? PASSIVE_SIDE_MARGIN : 1 - PASSIVE_SIDE_MARGIN - PASSIVE_SIDE_WIDTH)

  const left = (side + Math.random() * PASSIVE_SIDE_WIDTH) * rect.width
  const top = (PASSIVE_TOP_MIN + Math.random() * PASSIVE_TOP_SPREAD) * rect.height
  spawn(zone, text, left, top, 'is-passive', PASSIVE_FLOAT_LIFETIME_MS)
}

function spawn(zone: HTMLElement, text: string, left: number, top: number, extraClass: string, lifetimeMs: number): void {
  const floatText = document.createElement('div')
  floatText.className = ('float-text ' + extraClass).trim()
  floatText.textContent = text
  floatText.style.left = left + 'px'
  floatText.style.top = top + 'px'
  zone.appendChild(floatText)
  setTimeout(() => floatText.remove(), lifetimeMs)
}
