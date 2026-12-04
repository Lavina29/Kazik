/* Збереження стану. Єдине місце, що знає про localStorage —
   щоб замінити його на запит до сервера, досить переписати цей файл. */

import { SAVE_KEY } from './config.js'
import type { ClickerState } from './types.js'

export function saveState(state: ClickerState): void {
  // Місце для відправки стану на сервер:
  // fetch('/api/save', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(state) })
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state))
  } catch {
    // приватний режим або переповнене сховище — грати це не заважає
  }
}

export function loadSavedState(): Partial<ClickerState> | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    return raw ? (JSON.parse(raw) as Partial<ClickerState>) : null
  } catch {
    return null
  }
}
