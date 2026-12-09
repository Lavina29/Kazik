/* Яка локація відкрита на сторінці. Єдине місце, що знає про localStorage
   для цього вибору: сама розстановка живе в стані гри (ClickerState.board). */

import { findLocation, locations } from './data/locations.js'

export const LOCATION_KEY = 'ponyActiveLocation_v1'

/** Остання відкрита локація; якщо такої немає чи її прибрали — перша зі списку. */
export function loadActiveLocation(): string {
  try {
    const saved = localStorage.getItem(LOCATION_KEY)
    if (saved && findLocation(saved)) return saved
  } catch {
    // приватний режим — просто починаємо з першої
  }
  return locations[0].id
}

export function saveActiveLocation(id: string): void {
  try {
    localStorage.setItem(LOCATION_KEY, id)
  } catch {
    // приватний режим або переповнене сховище — грати це не заважає
  }
}
