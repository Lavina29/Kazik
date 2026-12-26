/* Точка входу клікера: збирає гру, сховище, акаунт та інтерфейс докупи.
   Гра стартує лише після входу — див. requireSignIn. */

import { createAccount } from '../account/index.js'
import { createAccountBar } from '../account/ui/accountBar.js'
import { createDrawers } from '../shared/ui/drawers.js'
import { createHelp } from '../shared/ui/help.js'
import { createNavDrawer } from '../shared/ui/nav.js'
import { sound } from '../shared/ui/sound.js'
import { clickerHelp } from './ui/helpText.js'
import { requireSignIn } from '../account/ui/authGate.js'
import { el } from '../shared/dom.js'
import type { PonyClicker } from './game/PonyClicker.js'
import { startAutosave, startPassiveIncome } from './game/loop.js'
import { adoptCloudSave, createGameSession } from './save.js'
import { showFloatText, showPassiveText } from './ui/effects.js'
import { formatNumber } from '../shared/format.js'
import { createCharacterMenu } from './ui/characterMenu.js'
import { createConfirmDialog } from './ui/modal.js'
import { createRenderer } from './ui/render.js'
import { buildShop } from './ui/shop.js'

const account = createAccount()
// Гаманець спільний для всіх сторінок — заводиться в save.ts.
const { game, cloud, onForeignSave } = createGameSession(account)

createAccountBar(account, { beforeSignOut: () => cloud.flush() })
createHelp(clickerHelp, 'Як грати')
createDrawers([createNavDrawer(), { tab: 'boostTab', panel: 'boostDrawer' }])
requireSignIn(account, user => startPonyClicker(user.id))

async function startPonyClicker(userId: string): Promise<void> {
  await adoptCloudSave(game, account, userId)

  // Картки створюються раніше за renderer, тому кличемо його через обгортку.
  let render: () => void = () => {}
  const refresh = (): void => render()

  // Сусідня вкладка або повернення «Назад» могли принести свіжіший стан.
  onForeignSave(refresh)

  const dialog = createConfirmDialog(refresh)
  const cards = buildShop(game, dialog, refresh)
  render = createRenderer(game, cards)

  const clickZone = el('clickZone')
  createCharacterMenu(game, refresh)
  bindClickTarget(game, clickZone, refresh)
  bindUltButton(game, refresh)
  bindResetButton(game, dialog)

  // Пасивний дохід теж видно: цифра злітає збоку від поні раз на секунду.
  startPassiveIncome(game, refresh, gained => showPassiveText(clickZone, '+' + formatNumber(gained)))
  startAutosave(game)
  render()
}

function bindClickTarget(game: PonyClicker, clickZone: HTMLElement, refresh: () => void): void {
  el<HTMLButtonElement>('clickTarget').addEventListener('click', event => {
    const { gained, crit } = game.clickHoof()
    sound().click(crit)
    showFloatText(clickZone, event, '+' + formatNumber(gained) + (crit ? ' крит!' : ''), crit ? 'is-crit' : '')
    refresh()
  })
}

/** Ульта: кнопка активна лише коли шкала енергії повна (див. render.ts). */
function bindUltButton(game: PonyClicker, refresh: () => void): void {
  el<HTMLButtonElement>('ultButton').addEventListener('click', () => {
    game.castUlt()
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
