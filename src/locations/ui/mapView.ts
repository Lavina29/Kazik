/* Печатки локацій на карті Еквестрії. Нічого не вирішує: отримує список
   локацій і розстановку, малює кнопки й повідомляє про клік.

   Координати беруться з даних (LocationDef.point) у відсотках, тому
   печатка тримається свого місця на карті за будь-якого розміру екрана. */

import { el } from '../../shared/dom.js'
import type { BoardState, LocationDef } from '../types.js'

/** Намалювати печатки поверх карти. */
export function renderMapPins(
  items: readonly LocationDef[],
  board: BoardState,
  onPick: (id: string) => void,
): void {
  const root = el('mapPins')
  root.replaceChildren(...items.map(item => {
    const placed = board[item.id]?.length ?? 0

    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'map-pin'
    button.style.setProperty('--x', String(item.point.x))
    button.style.setProperty('--y', String(item.point.y))
    button.style.setProperty('--accent', item.accent)
    button.title = item.blurb

    const seal = document.createElement('span')
    seal.className = 'map-seal'
    seal.setAttribute('aria-hidden', 'true')
    seal.textContent = item.icon

    const label = document.createElement('span')
    label.className = 'map-label'
    label.textContent = item.name

    const count = document.createElement('span')
    count.className = 'map-count'
    count.textContent = placed > 0 ? placed + ' на полі' : 'порожньо'
    label.appendChild(count)

    button.append(seal, label)
    button.addEventListener('click', () => onPick(item.id))
    return button
  }))
}
