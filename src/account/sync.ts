/* Злиття локальних даних із хмарними.

   Правило просте: нічого не губимо. Історія круток — це об'єднання двох
   списків без дублікатів; стан клікера — той, де більше здобуто бітсів
   (бо прогрес у клікері лише зростає). */

import type { HistoryStore, PullRecord } from '../history/types.js'
import type { RemoteApi } from './types.js'

/** Два записи вважаємо одним і тим самим крутом. */
export const recordKey = (record: PullRecord): string => `${record.at}|${record.name}`

export interface HistoryMerge {
  merged: PullRecord[]
  /** є локально, але немає в хмарі — це треба відправити */
  missingRemotely: PullRecord[]
  /** є в хмарі, але немає локально */
  missingLocally: PullRecord[]
}

export function mergeHistories(local: PullRecord[], remote: PullRecord[]): HistoryMerge {
  const localKeys = new Set(local.map(recordKey))
  const remoteKeys = new Set(remote.map(recordKey))

  const missingRemotely = local.filter(record => !remoteKeys.has(recordKey(record)))
  const missingLocally = remote.filter(record => !localKeys.has(recordKey(record)))

  const merged = [...local, ...missingLocally].sort((a, b) => a.at - b.at)
  return { merged, missingRemotely, missingLocally }
}

export interface SavePick {
  json: string | null
  source: 'local' | 'remote' | 'none'
}

/** Скільки всього здобуто бітсів у серіалізованому стані (0, якщо не розібрати). */
function minedBits(json: string | null): number {
  if (!json) return -1
  try {
    const parsed: unknown = JSON.parse(json)
    const mined = (parsed as { totalBitsMined?: unknown } | null)?.totalBitsMined
    return typeof mined === 'number' && Number.isFinite(mined) ? mined : 0
  } catch {
    return -1
  }
}

/** Який стан клікера лишаємо. За рівного прогресу перемагає локальний. */
export function pickSave(localJson: string | null, remoteJson: string | null): SavePick {
  const local = minedBits(localJson)
  const remote = minedBits(remoteJson)
  if (local < 0 && remote < 0) return { json: null, source: 'none' }
  if (remote > local) return { json: remoteJson, source: 'remote' }
  return { json: localJson, source: 'local' }
}

export interface HistorySyncResult {
  /** скільки записів прийшло з хмари */
  downloaded: number
  /** скільки локальних записів відправлено в хмару */
  uploaded: number
  total: number
}

/** Звести історію в сховищі з хмарною та повернути, що саме змінилось. */
export async function syncHistory(store: HistoryStore, remote: RemoteApi, userId: string): Promise<HistorySyncResult> {
  const local = store.load()
  const cloud = await remote.loadHistory(userId)
  const { merged, missingRemotely, missingLocally } = mergeHistories(local, cloud)

  if (missingRemotely.length) await remote.appendHistory(userId, missingRemotely)
  if (missingLocally.length) {
    store.clear()
    store.appendMany(merged)
  }

  return { downloaded: missingLocally.length, uploaded: missingRemotely.length, total: merged.length }
}
