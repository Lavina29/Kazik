/* Підпис активного івенту в смужці акаунта на сторінках клікера й банера.
   Якщо на сторінці такого посилання немає — нічого не робимо. */

import type { GameEvent } from '../types.js'

export function showActiveEvent(event: GameEvent, id: string = 'activeEvent'): void {
  const link = document.getElementById(id)
  if (!link) return
  link.textContent = event.emoji + ' ' + event.title
  link.title = 'Івенти: змінити режим гри'
}
