/* Злиття локальних даних із хмарними.

   Правило просте: нічого не губимо. Історія круток — це об'єднання двох
   списків без дублікатів; стан клікера — той, де більше здобуто бітсів
   (бо прогрес у клікері лише зростає). */

import type { ClickerState } from '../clicker/types.js'
import type { HistoryStore, PullRecord } from '../history/types.js'
import type { RemoteApi } from './types.js'

/** Два записи вважаємо одним і тим самим крутом. */
export const recordKey = (record: PullRecord): string => `${record.at}|${record.id}`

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
/** Розібране збереження; null — порожньо або сміття. */
function parseSave(json: string | null): Partial<ClickerState> | null {
  if (!json) return null
  try {
    const parsed: unknown = JSON.parse(json)
    return parsed && typeof parsed === 'object' ? parsed as Partial<ClickerState> : null
  } catch {
    return null
  }
}

const numberOf = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0

/**
 * Яке збереження свіжіше. Дивимось на час запису: сторінок у грі чотири,
 * і те, що зроблено на банері, у намайнаних бітсах ніяк не видно — саме
 * тому гарант колись і згорав. Збереження старого формату часу не мають,
 * тому для них лишається попереднє правило: більше намайнано — свіжіше.
 */
function isNewer(candidate: Partial<ClickerState>, than: Partial<ClickerState>): boolean {
  const left = numberOf(candidate.updatedAt)
  const right = numberOf(than.updatedAt)
  if (left !== right) return left > right
  return numberOf(candidate.totalBitsMined) > numberOf(than.totalBitsMined)
}

/** Який стан клікера лишаємо. За однакової свіжості перемагає локальний. */
export function pickSave(localJson: string | null, remoteJson: string | null): SavePick {
  const local = parseSave(localJson)
  const remote = parseSave(remoteJson)
  if (!local && !remote) return { json: null, source: 'none' }
  if (!local) return { json: remoteJson, source: 'remote' }
  if (remote && isNewer(remote, local)) return { json: remoteJson, source: 'remote' }
  return { json: localJson, source: 'local' }
}

/**
 * Звести два збереження в одне. За основу йде свіжіше, але лічильники,
 * які вміють лише рости, беремо найбільші з двох — щоб жодна сторінка,
 * що відстала (вкладка з кешу браузера, другий пристрій), не відкотила
 * намайнане назад.
 */
export function mergeSaves(localJson: string | null, remoteJson: string | null): SavePick {
  const pick = pickSave(localJson, remoteJson)
  const base = parseSave(pick.json)
  const other = parseSave(pick.source === 'remote' ? localJson : remoteJson)
  if (!base || !other) return pick

  const merged: Partial<ClickerState> = { ...base }
  for (const field of GROWING_FIELDS) {
    merged[field] = Math.max(numberOf(base[field]), numberOf(other[field]))
  }
  return { json: JSON.stringify(merged), source: pick.source }
}

/** Лічильники, які за правилами гри лише зростають. */
const GROWING_FIELDS = ['totalBitsMined', 'sparksEverGranted'] as const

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
