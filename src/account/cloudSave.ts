/* Відправка стану клікера в хмару — з паузою, щоб не слати запит на кожен клік. */

import type { AccountService } from './service.js'

export interface CloudSaver {
  /** Запам'ятати стан і надіслати його за мить (якщо є вхід). */
  push(json: string): void
  /** Надіслати негайно те, що чекає. */
  flush(): Promise<void>
}

export const CLOUD_SAVE_DELAY_MS = 4000

export function createCloudSaver(service: AccountService, delayMs: number = CLOUD_SAVE_DELAY_MS): CloudSaver {
  let pending: string | null = null
  let timer: ReturnType<typeof setTimeout> | null = null

  const send = async (): Promise<void> => {
    timer = null
    const state = service.getState()
    const json = pending
    pending = null
    if (!json || state.status !== 'user' || !service.api) return

    try {
      await service.api.remote.saveState(state.user.id, json)
    } catch (error) {
      console.warn('Не вдалося зберегти стан у хмарі:', error)
    }
  }

  return {
    push(json) {
      if (service.getState().status !== 'user') return
      pending = json
      if (timer === null) timer = setTimeout(() => void send(), delayMs)
    },
    flush: send,
  }
}
