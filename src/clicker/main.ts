/* Точка входу клікера: збирає гру, сховище, акаунт та інтерфейс докупи.
   Гра стартує лише після входу — див. requireSignIn. */

import { createAccount } from '../account/index.js'
import { createCloudSaver } from '../account/cloudSave.js'
import { pickSave } from '../account/sync.js'
import { createAccountBar } from '../account/ui/accountBar.js'
import { requireSignIn } from '../account/ui/authGate.js'
import type { AccountService } from '../account/service.js'
import { bitsMultiplier } from '../events/catalog.js'
import { createEventStore } from '../events/store.js'
import { showActiveEvent } from '../events/ui/badge.js'
import { el } from '../shared/dom.js'
import { PonyClicker } from './game/PonyClicker.js'
import { startAutosave, startPassiveIncome } from './game/loop.js'
import { loadSavedState, saveState } from './storage.js'
import { showFloatText } from './ui/effects.js'
import { formatNumber } from './ui/format.js'
import { createCharacterMenu } from './ui/characterMenu.js'
import { createConfirmDialog } from './ui/modal.js'
import { createRenderer } from './ui/render.js'
import { buildShop } from './ui/shop.js'

const account = createAccount()
const cloud = createCloudSaver(account)
const activeEvent = createEventStore().load()

createAccountBar(account, { beforeSignOut: () => cloud.flush() })
showActiveEvent(activeEvent)
requireSignIn(account, user => startPonyClicker(user.id))

async function startPonyClicker(userId: string): Promise<void> {
  // Кожна зміна стану йде і в localStorage, і в хмару.
  const game = new PonyClicker({
    onStateChange: state => {
      saveState(state)
      cloud.push(JSON.stringify(state))
    },
  })
  game.eventMultiplier = bitsMultiplier(activeEvent)
  game.loadState(loadSavedState())
  await adoptCloudSave(game, account, userId)

  // Картки створюються раніше за renderer, тому кличемо його через обгортку.
  let render: () => void = () => {}
  const refresh = (): void => render()

  const dialog = createConfirmDialog(refresh)
  const cards = buildShop(game, dialog, refresh)
  render = createRenderer(game, cards)

  createCharacterMenu(game, refresh)
  bindClickTarget(game, refresh)
  bindResetButton(game, dialog)

  startPassiveIncome(game, refresh)
  startAutosave(game)
  render()
}

/**
 * Зводимо збереження: лишається те, де більше здобуто бітсів (див. pickSave).
 * Якщо виграв локальний — одразу кладемо його в хмару.
 */
async function adoptCloudSave(game: PonyClicker, service: AccountService, userId: string): Promise<void> {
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

function bindClickTarget(game: PonyClicker, refresh: () => void): void {
  const clickZone = el('clickZone')
  el<HTMLButtonElement>('clickTarget').addEventListener('click', event => {
    const gained = game.clickHoof()
    showFloatText(clickZone, event, '+' + formatNumber(gained))
    refresh()
  })
}

function bindResetButton(game: PonyClicker, dialog: ReturnType<typeof createConfirmDialog>): void {
  el<HTMLButtonElement>('resetBtn').addEventListener('click', () => {
    dialog.ask('Точно почати спочатку? Весь прогрес зникне.', 'Так, скинути', () => {
      game.loadState(null)
      game.notifyStateChange()
    })
  })
}
