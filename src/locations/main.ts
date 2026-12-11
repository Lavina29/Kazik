/* Точка входу сторінки однієї локації (location.html?id=…). Тут живе вся
   взаємодія: яка фігура «в руці», як вона повернута, де наведено курсор.
   Правила (влазить чи ні, баффи) — у board.ts і buffs.ts, показ — у ui/view.ts,
   розстановка — у стані гри. Сама карта зі списком країв — на locations.html.

   Гаманець і розстановка спільні з клікером (clicker/save.ts): поставлена
   поні одразу лягає в localStorage й іде в хмару. Хто в колекції — береться
   з історії круток банера. */

import { createAccount } from '../account/index.js'
import { syncHistory } from '../account/sync.js'
import { createAccountBar } from '../account/ui/accountBar.js'
import { requireSignIn } from '../account/ui/authGate.js'
import { adoptCloudSave, createGameSession } from '../clicker/save.js'
import { ownedCollection } from '../history/collection.js'
import { createWebStore } from '../history/webStore.js'
import { el } from '../shared/dom.js'
import { ponyNameOf } from '../ponies/pony.js'
import { roster } from '../ponies/roster.js'
import { cellsError, gridOf, orient, placeErrorText, placementAt, placementCells } from './board.js'
import { figureOf } from './data/figures.js'
import { findLocation, locations } from './data/locations.js'
import { loadActiveLocation, saveActiveLocation } from './store.js'
import type { Cell, Placement, Rotation } from './types.js'
import { createDrawers } from '../shared/ui/drawers.js'
import { moveAccountAction, navLinks } from '../shared/ui/nav.js'
import { createHelp } from '../shared/ui/help.js'
import { locationHelp } from './ui/helpText.js'
import { createLocationsView, type PreviewModel, type TrayItem, type TrayState } from './ui/view.js'

const account = createAccount()
const { game, cloud } = createGameSession(account)

createAccountBar(account, { beforeSignOut: () => cloud.flush() })
requireSignIn(account, user => startLocations(user.id))

/** Фігура в руці: яка поні й як повернута. */
interface Held {
  pony: string
  rot: Rotation
  flip: boolean
}

const HINT = 'Оберіть поні зі списку, наведіть на поле й клацніть. R — повернути, F — віддзеркалити, Esc — прибрати з руки.'

/** Яку локацію відкривати: ту, що в адресі, інакше останню відкриту. */
function startingLocation(): string {
  const asked = new URLSearchParams(window.location.search).get('id')
  return asked && findLocation(asked) ? asked : loadActiveLocation()
}

async function startLocations(userId: string): Promise<void> {
  const store = createWebStore()
  await adoptCloudSave(game, account, userId)
  if (account.api) {
    try {
      await syncHistory(store, account.api.remote, userId)
    } catch (error) {
      console.warn('Не вдалося звести історію з хмарою:', error)
    }
  }

  let locationId = startingLocation()
  let held: Held | null = null
  let hover: Cell | null = null
  let status = HINT

  const drawers = createDrawers([
    { tab: 'switchTab', panel: 'switchDrawer' },
    { tab: 'buffTab', panel: 'buffDrawer' },
  ])
  // Ліва шухляда тут уже є — меню сайту стає під список локацій, щоб
  // на краю екрана не з'явилась друга вкладка поверх першої.
  const menu = el('switchDrawer')
  menu.appendChild(navLinks('Решта гри'))
  moveAccountAction(menu)

  const view = createLocationsView({
    onLocation: id => {
      locationId = id
      saveActiveLocation(id)
      // Адреса йде за вибором: перезавантаження лишить гравця тут же.
      window.history.replaceState(null, '', 'location.html?id=' + encodeURIComponent(id))
      drawers.closeAll()
      hover = null
      status = held ? 'Фігура лишилась у руці — поставте її тут.' : HINT
      refresh()
    },
    onTray: pony => pickFromTray(pony),
    onCellHover: cell => {
      hover = cell
      repaintPreview()
    },
    onCellClick: cell => clickCell(cell),
    onRotate: () => rotate(),
    onFlip: () => flip(),
    onDrop: () => drop(),
  })

  // ---------- Модель для показу ----------
  const owned = (): Set<string> => new Set(ownedCollection(store.load(), roster).map(entry => entry.id))

  function trayItems(): TrayItem[] {
    const have = owned()
    return roster.flatMap((pony): TrayItem[] => {
      const figure = figureOf(pony.id)
      if (!figure) return []
      const placedId = game.placedLocation(pony.id)
      const placedAt = placedId ? findLocation(placedId)?.name ?? placedId : null

      let state: TrayState = 'free'
      if (!have.has(pony.id)) state = 'missing'
      else if (pony.id === game.characterId) state = 'active'
      else if (held?.pony === pony.id) state = 'held'
      else if (placedId === locationId) state = 'here'
      else if (placedId) state = 'elsewhere'
      return [{ pony, figure, state, placedAt }]
    })
  }

  function refresh(): void {
    const location = findLocation(locationId) ?? locations[0]
    view.render({ location, board: game.board, tray: trayItems(), heldPony: held?.pony ?? null, status })
    repaintPreview()
  }

  // ---------- Фігура в руці ----------
  /** Розстановка для курсора: «перша» клітинка фігури лягає під курсор. */
  function placementUnder(cell: Cell): Placement | null {
    if (!held) return null
    const figure = figureOf(held.pony)
    if (!figure) return null
    const first = orient(figure.cells, held.rot, held.flip)[0]
    return { pony: held.pony, x: cell.x - first.x, y: cell.y - first.y, rot: held.rot, flip: held.flip }
  }

  function previewAt(cell: Cell | null): PreviewModel | null {
    const placement = cell ? placementUnder(cell) : null
    const location = findLocation(locationId)
    if (!placement || !location) return null
    const others = (game.board[location.id] ?? []).filter(item => item.pony !== placement.pony)
    const cells = placementCells(placement)
    return {
      cells,
      valid: cellsError(gridOf(location), cells, others) === null,
      color: figureOf(placement.pony)?.color ?? '#fff',
    }
  }

  function repaintPreview(): void {
    view.paintPreview(previewAt(hover))
  }

  function pickFromTray(id: string): void {
    const placed = game.placedLocation(id)
    // Клік по вже поставленій поні — взяти її в руку з тим самим поворотом.
    const current = placed ? game.board[placed]?.find(item => item.pony === id) : undefined
    if (held?.pony === id) {
      drop()
      return
    }
    const name = ponyNameOf(id)
    if (current && placed === locationId) {
      game.removeFromBoard(id)
      status = name + ' знята з поля — поставте її знову або клацніть ще раз по списку.'
    } else {
      status = placed ? name + ' переїде сюди з іншої локації.' : HINT
    }
    held = { pony: id, rot: current?.rot ?? 0, flip: current?.flip ?? false }
    refresh()
  }

  function clickCell(cell: Cell): void {
    const location = findLocation(locationId)
    if (!location) return

    if (!held) {
      // Порожніми руками по поставленій фігурі — взяти її.
      const target = placementAt(game.board[location.id] ?? [], cell)
      if (target) pickFromTray(target.pony)
      return
    }

    const placement = placementUnder(cell)
    if (!placement) return
    const result = game.placeOnBoard(location.id, placement)
    if (result.ok) {
      status = ponyNameOf(held.pony) + ' стоїть на полі. ' + HINT
      held = null
    } else {
      status = placeErrorText[result.reason]
    }
    refresh()
  }

  function rotate(): void {
    if (!held) return
    held = { ...held, rot: ((held.rot + 1) % 4) as Rotation }
    repaintPreview()
  }

  function flip(): void {
    if (!held) return
    held = { ...held, flip: !held.flip }
    repaintPreview()
  }

  function drop(): void {
    if (!held) return
    status = ponyNameOf(held.pony) + ' повернулась до списку.'
    held = null
    refresh()
  }

  document.addEventListener('keydown', event => {
    if (event.target instanceof HTMLInputElement) return
    // Поки відкрита довідка, клавіші поля не працюють: Esc закриває саме її.
    if (document.querySelector('dialog[open]')) return
    const key = event.key.toLowerCase()
    if (key === 'r' || key === 'к') rotate() // «к» — та сама клавіша в українській розкладці
    else if (key === 'f' || key === 'а') flip()
    // Esc спершу прибирає відкриту шухляду, і лише потім фігуру з руки.
    else if (key === 'escape') drawers.anyOpen() ? drawers.closeAll() : drop()
  })

  refresh()
  createHelp(locationHelp, 'Як працюють локації')
}

