/* Точка входу клікера: збирає гру, сховище, акаунт та інтерфейс докупи.
   Усе інше нічого не знає одне про одного — зв'язки тільки тут. */

import { createAccount } from '../account/index.js'
import { createCloudSaver } from '../account/cloudSave.js'
import { pickSave } from '../account/sync.js'
import { createAccountBar } from '../account/ui/accountBar.js'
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

function startPonyClicker(): void {
  const account = createAccount()
  const cloud = createCloudSaver(account)

  // Кожна зміна стану йде і в localStorage, і (як є вхід) у хмару.
  const game = new PonyClicker({
    onStateChange: state => {
      saveState(state)
      cloud.push(JSON.stringify(state))
    },
  })
  game.loadState(loadSavedState())

  // Картки створюються раніше за renderer, тому кличемо його через обгортку.
  let render: () => void = () => {}
  const refresh = (): void => render()

  const dialog = createConfirmDialog(refresh)
  const cards = buildShop(game, dialog, refresh)
  render = createRenderer(game, cards)

  createAccountBar(account, {
    async onSignedIn(user) {
      await adoptCloudSave(game, account, user.id)
      refresh()
    },
  })

  createCharacterMenu(game, refresh)
  bindClickTarget(game, refresh)
  bindResetButton(game, dialog)

  startPassiveIncome(game, refresh)
  startAutosave(game)
  render()
}

/**
 * Після входу зводимо збереження: лишається те, де більше здобуто бітсів
 * (див. pickSave). Якщо виграв локальний — одразу кладемо його в хмару.
 */
async function adoptCloudSave(game: PonyClicker, account: ReturnType<typeof createAccount>, userId: string): Promise<void> {
  if (!account.api) return

  const localJson = JSON.stringify(game.serialize())
  const remoteJson = await account.api.remote.loadSave(userId)
  const pick = pickSave(localJson, remoteJson)

  if (pick.source === 'remote' && pick.json) {
    game.loadState(JSON.parse(pick.json) as ReturnType<PonyClicker['serialize']>)
    saveState(game.serialize())
    return
  }
  await account.api.remote.saveState(userId, localJson)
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

startPonyClicker()
