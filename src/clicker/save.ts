/* Збереження клікера на будь-якій сторінці. Гаманець один на всю гру:
   клікер витрачає бітси, банер — Іскри за крутки, древо навичок —
   матеріали. Тому всі чотири сторінки заводять гру однаково: звідси.

   Локальне сховище головне, у хмару стан іде слідом (account/cloudSave.ts).

   Тонкощі, через які гарант колись згорав: сторінка тримає свою копію
   стану в пам'яті й пише її цілком. Якщо вкладку підняли з кеша браузера
   («Назад») або вона просто лишилась відкритою в сусідній вкладці, її
   копія вже застаріла — і автозбереження затирає те, що зробили на іншій
   сторінці. Тому тут є watchForeignSaves: щойно чужа сторінка записала
   свіжіший стан, ми його підхоплюємо, а не воюємо з ним. */

import { createCloudSaver, type CloudSaver } from '../account/cloudSave.js'
import type { AccountService } from '../account/service.js'
import { mergeSaves } from '../account/sync.js'
import { PonyClicker } from './game/PonyClicker.js'
import { SAVE_KEY } from './config.js'
import { loadSavedState, saveState } from './storage.js'
import type { ClickerState } from './types.js'

export interface GameSession {
  game: PonyClicker
  cloud: CloudSaver
  /**
   * Підписатися на стан, який підхопили з іншої сторінки, — щоб сторінка
   * перемалювалась. Сторінка заводиться раніше за свій renderer, тому
   * слухача приймаємо окремо, а не параметром.
   */
  onForeignSave(listener: () => void): void
}

/** Гра, підключена до localStorage і до хмари. Стан ще не зведено — див. adoptCloudSave. */
export function createGameSession(account: AccountService): GameSession {
  const cloud = createCloudSaver(account)
  const game = new PonyClicker({
    onStateChange: state => {
      saveState(state)
      cloud.push(JSON.stringify(state))
    },
  })
  game.loadState(loadSavedState())

  const listeners = new Set<() => void>()
  watchForeignSaves(game, () => { for (const listener of listeners) listener() })
  return { game, cloud, onForeignSave: listener => { listeners.add(listener) } }
}

/**
 * Стежити за збереженнями, які пише не ця сторінка.
 *
 * Два випадки, і обидва колись з'їдали гарант:
 *   storage  — сусідня вкладка (клікер цокає й зберігається сам собою);
 *   pageshow — сторінку підняли з кеша браузера кнопкою «Назад», і вона
 *              повертається з тим станом, який пам'ятала до переходу.
 *
 * Чуже забираємо лише тоді, коли воно справді свіжіше за наше, —
 * інакше власний же запис відкотив би щойно зроблене.
 */
export function watchForeignSaves(game: PonyClicker, onAdopt?: () => void): void {
  if (typeof window === 'undefined') return

  const adopt = (): void => {
    const stored = loadSavedState()
    if (!stored || !isNewer(stored, game.updatedAt)) return
    game.loadState(stored)
    onAdopt?.()
  }

  window.addEventListener('storage', event => {
    if (event.key === SAVE_KEY) adopt()
  })
  window.addEventListener('pageshow', event => {
    if ((event as PageTransitionEvent).persisted) adopt()
  })
}

const isNewer = (stored: Partial<ClickerState>, mine: number): boolean =>
  (typeof stored.updatedAt === 'number' ? stored.updatedAt : 0) > mine

/**
 * Звести збереження з хмарним: за основу йде свіжіше, а лічильники, що
 * лише ростуть, беруться найбільші (див. mergeSaves). Якщо виграло наше —
 * одразу кладемо його в хмару.
 */
export async function adoptCloudSave(game: PonyClicker, service: AccountService, userId: string): Promise<void> {
  if (!service.api) return

  try {
    const localJson = JSON.stringify(game.serialize())
    const remoteJson = await service.api.remote.loadSave(userId)
    const merged = mergeSaves(localJson, remoteJson)

    if (merged.json && merged.json !== localJson) {
      game.loadState(JSON.parse(merged.json) as Partial<ClickerState>)
      saveState(game.serialize())
    }
    if (merged.source === 'local') await service.api.remote.saveState(userId, merged.json ?? localJson)
  } catch (error) {
    console.warn('Не вдалося звести збереження з хмарою:', error)
  }
}
