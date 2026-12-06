/* Стан акаунта та дії над ним. Про DOM не знає нічого. */

import { describeError } from './errors.js'
import type { AccountApi, AccountState, Credentials } from './types.js'

export interface AccountService {
  getState(): AccountState
  /** Повертає функцію відписки. Слухача одразу кличемо з поточним станом. */
  subscribe(listener: (state: AccountState) => void): () => void
  /** Перевірити, чи є жива сесія. */
  refresh(): Promise<void>
  register(credentials: Required<Credentials>): Promise<void>
  login(credentials: Credentials): Promise<void>
  logout(): Promise<void>
  readonly api: AccountApi | null
}

/** api === null -> акаунти не налаштовані, сторінка працює як раніше. */
export function createAccountService(api: AccountApi | null): AccountService {
  let state: AccountState = api ? { status: 'loading' } : { status: 'unconfigured' }
  const listeners = new Set<(state: AccountState) => void>()

  const setState = (next: AccountState): void => {
    state = next
    for (const listener of listeners) listener(state)
  }

  /** Будь-яку помилку Appwrite перетворюємо на зрозумілий текст. */
  const run = async <T>(action: () => Promise<T>): Promise<T> => {
    try {
      return await action()
    } catch (error) {
      throw new Error(describeError(error))
    }
  }

  return {
    api,
    getState: () => state,

    subscribe(listener) {
      listeners.add(listener)
      listener(state)
      return () => listeners.delete(listener)
    },

    async refresh() {
      if (!api) return
      setState({ status: 'loading' })
      const user = await api.auth.current()
      setState(user ? { status: 'user', user } : { status: 'guest' })
    },

    async register(credentials) {
      if (!api) throw new Error('Акаунти не налаштовані.')
      const user = await run(() => api.auth.register(credentials))
      setState({ status: 'user', user })
    },

    async login(credentials) {
      if (!api) throw new Error('Акаунти не налаштовані.')
      const user = await run(() => api.auth.login(credentials))
      setState({ status: 'user', user })
    },

    async logout() {
      if (!api) return
      await run(() => api.auth.logout())
      setState({ status: 'guest' })
    },
  }
}
