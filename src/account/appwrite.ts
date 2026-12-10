/* Реалізація AuthApi та RemoteApi поверх Appwrite.
   Це єдиний файл, який справді говорить із хмарою. */

import type { Models } from 'appwrite'
import { pullIdOf } from '../ponies/legacy.js'
import type { PullRarity, PullRecord } from '../history/types.js'
import type { AppwriteBundle } from './sdk.js'
import type { AccountApi, AccountUser, AuthApi, Credentials, RemoteApi } from './types.js'

/** Скільки записів історії тягнемо за раз (ліміт Appwrite на сторінку). */
const HISTORY_PAGE = 100
const HISTORY_MAX_PAGES = 20

interface PullRow extends Models.Row {
  userId: string
  at: number
  /**
   * Стовпчик у хмарі так і зветься `name`, але лежить у ньому постійний id
   * поні або матеріалу. Перейменувати стовпчик можна лише з ключем API
   * (npm run setup:appwrite), а користі з цього — нуль, тож не чіпаємо.
   * Записи, зроблені до появи id, перекладає pullIdOf.
   */
  name: string
  rarity: number
  standart: boolean
}

interface SaveRow extends Models.Row {
  userId: string
  state: string
  updatedAt: number
}

/** Рідкість із хмари: 3★ — матеріал прокачки, усе незнайоме вважаємо 4★. */
const toRarity = (value: number): PullRarity => (value === 5 ? 5 : value === 3 ? 3 : 4)

const toUser = (account: { $id: string; name: string; email: string }): AccountUser => ({
  id: account.$id,
  name: account.name || account.email,
  email: account.email,
})

export function createAuthApi(bundle: AppwriteBundle): AuthApi {
  const { account, sdk } = bundle

  return {
    async current() {
      try {
        return toUser(await account.get())
      } catch {
        return null // гість: сесії немає
      }
    },

    async register({ email, password, name }) {
      await account.create({ userId: sdk.ID.unique(), email, password, name })
      return this.login({ email, password })
    },

    async login({ email, password }) {
      await account.createEmailPasswordSession({ email, password })
      return toUser(await account.get())
    },

    async logout() {
      await account.deleteSession({ sessionId: 'current' })
    },
  }
}

export function createRemoteApi(bundle: AppwriteBundle): RemoteApi {
  const { tables, sdk, config } = bundle
  const { databaseId } = config
  const ownerPermissions = (userId: string): string[] => [
    sdk.Permission.read(sdk.Role.user(userId)),
    sdk.Permission.update(sdk.Role.user(userId)),
    sdk.Permission.delete(sdk.Role.user(userId)),
  ]

  return {
    async loadHistory(userId) {
      const records: PullRecord[] = []

      for (let page = 0; page < HISTORY_MAX_PAGES; page++) {
        const result = await tables.listRows<PullRow>({
          databaseId,
          tableId: config.tables.pulls,
          queries: [
            sdk.Query.equal('userId', userId),
            sdk.Query.orderAsc('at'),
            sdk.Query.limit(HISTORY_PAGE),
            sdk.Query.offset(page * HISTORY_PAGE),
          ],
        })
        records.push(...result.rows.map(row => {
          const rarity = toRarity(row.rarity)
          return {
            at: row.at,
            id: pullIdOf(row.name, rarity),
            rarity,
            standart: row.standart,
          } satisfies PullRecord
        }))
        if (result.rows.length < HISTORY_PAGE) break
      }

      return records
    },

    async appendHistory(userId, records) {
      // послідовно: пачок тут одиниці, а помилку видно одразу
      for (const record of records) {
        await tables.createRow({
          databaseId,
          tableId: config.tables.pulls,
          rowId: sdk.ID.unique(),
          data: { userId, at: record.at, name: record.id, rarity: record.rarity, standart: record.standart },
          permissions: ownerPermissions(userId),
        })
      }
    },

    async clearHistory(userId) {
      const result = await tables.listRows<PullRow>({
        databaseId,
        tableId: config.tables.pulls,
        queries: [sdk.Query.equal('userId', userId), sdk.Query.limit(HISTORY_PAGE * HISTORY_MAX_PAGES)],
      })
      for (const row of result.rows) {
        await tables.deleteRow({ databaseId, tableId: config.tables.pulls, rowId: row.$id })
      }
    },

    async loadSave(userId) {
      try {
        const row = await tables.getRow<SaveRow>({
          databaseId,
          tableId: config.tables.saves,
          rowId: userId,
        })
        return row.state ?? null
      } catch {
        return null // ще нічого не зберігали
      }
    },

    async saveState(userId, json) {
      await tables.upsertRow({
        databaseId,
        tableId: config.tables.saves,
        rowId: userId,
        data: { userId, state: json, updatedAt: Date.now() },
        permissions: ownerPermissions(userId),
      })
    },
  }
}

export const createAccountApi = (bundle: AppwriteBundle): AccountApi => ({
  auth: createAuthApi(bundle),
  remote: createRemoteApi(bundle),
})
