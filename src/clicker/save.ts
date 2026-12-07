/* Збереження клікера на будь-якій сторінці. Гаманець один на всю гру:
   клікер витрачає бітси, банер — Іскри за крутки, древо навичок —
   матеріали. Тому всі три сторінки заводять гру однаково: звідси.

   Локальне сховище головне, у хмару стан іде слідом (account/cloudSave.ts). */

import { createCloudSaver, type CloudSaver } from '../account/cloudSave.js'
import type { AccountService } from '../account/service.js'
import { pickSave } from '../account/sync.js'
import { PonyClicker } from './game/PonyClicker.js'
import { loadSavedState, saveState } from './storage.js'

export interface GameSession {
  game: PonyClicker
  cloud: CloudSaver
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
  return { game, cloud }
}

/**
 * Зводимо збереження: лишається те, де більше здобуто бітсів (див. pickSave).
 * Якщо виграв локальний — одразу кладемо його в хмару.
 */
export async function adoptCloudSave(game: PonyClicker, service: AccountService, userId: string): Promise<void> {
  if (!service.api) return

  try {
    const localJson = JSON.stringify(game.serialize())
    const remoteJson = await service.api.remote.loadSave(userId)
    const pick = pickSave(localJson, remoteJson)

    if (pick.source === 'remote' && pick.json) {
      game.loadState(JSON.parse(pick.json) as ReturnType<PonyClicker['serialize']>)
      saveState(game.serialize())
      return
    }
    await service.api.remote.saveState(userId, localJson)
  } catch (error) {
    console.warn('Не вдалося звести збереження з хмарою:', error)
  }
}
