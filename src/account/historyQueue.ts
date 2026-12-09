/* Відправка історії круток у хмару — пачками.

   Крутка тепер пишеться кожна (разом з матеріалами 3★), тож слати окремий
   запит на кожну — це черга запитів при швидкому клацанні. Накопичуємо й
   відправляємо разом; що не доїхало, однаково підхопить syncHistory при
   наступному відкритті сторінки. */

import type { PullRecord } from '../history/types.js'
import type { AccountService } from './service.js'

export const HISTORY_UPLOAD_DELAY_MS = 2000

export interface HistoryUploader {
  /** Поставити крутку в чергу на відправку. */
  add(record: PullRecord): void
  /** Відправити негайно все, що чекає. */
  flush(): Promise<void>
}

export function createHistoryUploader(
  service: AccountService,
  userId: string,
  delayMs: number = HISTORY_UPLOAD_DELAY_MS,
): HistoryUploader {
  let queue: PullRecord[] = []
  let timer: ReturnType<typeof setTimeout> | null = null

  const send = async (): Promise<void> => {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    if (!queue.length || !service.api) return

    const batch = queue
    queue = []
    try {
      await service.api.remote.appendHistory(userId, batch)
    } catch (error) {
      // Повертаємо в чергу: наступна спроба або syncHistory їх дошле.
      queue = [...batch, ...queue]
      console.warn('Не вдалося відправити крутки в хмару:', error)
    }
  }

  return {
    add(record) {
      if (!service.api) return
      queue.push(record)
      if (timer === null) timer = setTimeout(() => void send(), delayMs)
    },
    flush: send,
  }
}
