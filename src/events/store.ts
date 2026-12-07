/* Який режим вибрано. Лежить у localStorage цього браузера — там само,
   де збереження клікера й історія круток (див. shared/localData.ts).
   У хмару поки не ходить: нової колонки в Appwrite для цього не треба. */

import { playableOrDefault, resolveEvent } from './catalog.js'
import type { GameEvent } from './types.js'

export const ACTIVE_EVENT_KEY = 'ponyActiveEvent_v1'

export interface EventStore {
  /** Активний івент; якщо вибраного вже немає або він завершився — звичайний. */
  load(): GameEvent
  save(id: string): void
}

export function createEventStore(key: string = ACTIVE_EVENT_KEY): EventStore {
  return {
    load() {
      try {
        return playableOrDefault(resolveEvent(localStorage.getItem(key)))
      } catch {
        // приватний режим — граємо у звичайному
        return resolveEvent(null)
      }
    },

    save(id) {
      try {
        localStorage.setItem(key, id)
      } catch {
        // нема де зберегти — вибір доживе до перезавантаження сторінки
      }
    },
  }
}
