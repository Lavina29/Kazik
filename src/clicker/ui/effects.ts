/* Дрібна анімація: цифра, що злітає вгору після кліку. */

import { FLOAT_TEXT_LIFETIME_MS } from '../config.js'

const HORIZONTAL_SPREAD = 30
const OFFSET_X = 10
const OFFSET_Y = 20

export function showFloatText(zone: HTMLElement, event: MouseEvent, text: string, extraClass = ''): void {
  const rect = zone.getBoundingClientRect()
  const floatText = document.createElement('div')
  floatText.className = ('float-text ' + extraClass).trim()
  floatText.textContent = text
  floatText.style.left = (event.clientX - rect.left - OFFSET_X + (Math.random() * HORIZONTAL_SPREAD - HORIZONTAL_SPREAD / 2)) + 'px'
  floatText.style.top = (event.clientY - rect.top - OFFSET_Y) + 'px'
  zone.appendChild(floatText)
  setTimeout(() => floatText.remove(), FLOAT_TEXT_LIFETIME_MS)
}
