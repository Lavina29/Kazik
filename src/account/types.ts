/* Акаунти: типи й межі модуля.

   Усе спілкування з Appwrite сховане за двома інтерфейсами — AuthApi та
   RemoteApi. Завдяки цьому логіку можна перевіряти з підробленими
   реалізаціями, не маючи доступу до хмари. */

import type { PullRecord } from '../history/types.js'

export interface AccountUser {
  id: string
  name: string
  email: string
}

/** Що зараз відбувається з акаунтом. */
export type AccountState =
  /** у public/appwrite-config.js не заповнено projectId */
  | { status: 'unconfigured' }
  | { status: 'loading' }
  | { status: 'guest' }
  | { status: 'user'; user: AccountUser }

export interface Credentials {
  email: string
  password: string
  /** лише для реєстрації */
  name?: string
}

/** Вхід/реєстрація/вихід. */
export interface AuthApi {
  current(): Promise<AccountUser | null>
  register(credentials: Required<Credentials>): Promise<AccountUser>
  login(credentials: Credentials): Promise<AccountUser>
  logout(): Promise<void>
}

/** Дані користувача в хмарі. Стан клікера ходить серіалізованим рядком,
    щоб модуль акаунтів не залежав від нутрощів гри. */
export interface RemoteApi {
  loadHistory(userId: string): Promise<PullRecord[]>
  appendHistory(userId: string, records: PullRecord[]): Promise<void>
  clearHistory(userId: string): Promise<void>
  loadSave(userId: string): Promise<string | null>
  saveState(userId: string, json: string): Promise<void>
}

export interface AccountApi {
  auth: AuthApi
  remote: RemoteApi
}
