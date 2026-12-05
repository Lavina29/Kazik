/* Точка входу клікера: збирає гру, сховище та інтерфейс докупи.
   Усе інше нічого не знає одне про одного — зв'язки тільки тут. */

import { PonyClicker } from './game/PonyClicker.js'
import { startAutosave, startPassiveIncome } from './game/loop.js'
import { loadSavedState, saveState } from './storage.js'
import { el } from '../shared/dom.js'
import { showFloatText } from './ui/effects.js'
import { formatNumber } from './ui/format.js'
import { createCharacterMenu } from './ui/characterMenu.js'
import { createConfirmDialog } from './ui/modal.js'
import { createRenderer } from './ui/render.js'
import { buildShop } from './ui/shop.js'

function startPonyClicker(): void {
  const game = new PonyClicker({ onStateChange: saveState })
  game.loadState(loadSavedState())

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
