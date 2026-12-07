/* Локальні дані гри прив'язані до браузера, а не до акаунта.
   Тому під час виходу їх треба прибрати — інакше прогрес одного гравця
   домішається до іншого, який увійде в цьому ж браузері. */

import { SAVE_KEY } from '../clicker/config.js'
import { ACTIVE_EVENT_KEY } from '../events/store.js'
import { HISTORY_KEY } from '../history/webStore.js'

export function clearLocalGameData(): void {
  for (const key of [SAVE_KEY, HISTORY_KEY, ACTIVE_EVENT_KEY]) {
    try {
      localStorage.removeItem(key)
    } catch {
      // приватний режим — нічого прибирати
    }
  }
}
