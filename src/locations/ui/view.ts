/* Малювання сторінки локації. Нічого не вирішує: отримує готову модель
   (що зараз вибрано, що стоїть на полі) і викликає обробники, які передав main.ts.

   Список, поле й інфопанель перемальовуються повністю за кожну зміну —
   вони маленькі. Лише підсвітка під курсором оновлюється окремо (paintPreview),
   щоб не перебудовувати поле на кожен рух миші.

   Фон і кольори теж звідси: малюнок локації лягає під сторінку, а її
   --accent іде на body, звідки його беруть пергаментні області. */

import { ponyNameOf, type Pony } from '../../ponies/pony.js'
import { describeBonuses } from '../../skills-screen/text.js'
import { el } from '../../shared/dom.js'
import { gridOf, placementCells, usableCells } from '../board.js'
import { boardBonuses, chargeOf, locationBonuses } from '../buffs.js'
import { locations } from '../data/locations.js'
import type { BoardState, Cell, Figure, LocationDef } from '../types.js'

/** Стан картки поні у списку. */
export type TrayState = 'free' | 'held' | 'here' | 'elsewhere' | 'active' | 'missing'

export interface TrayItem {
  pony: Pony
  figure: Figure
  state: TrayState
  /** назва локації, де поні стоїть (для 'here' і 'elsewhere') */
  placedAt: string | null
}

/** Що зараз «в руці»: фігура, яку гравець несе до поля. */
export interface PreviewModel {
  cells: Cell[]
  valid: boolean
  color: string
}

export interface ViewModel {
  location: LocationDef
  board: BoardState
  tray: TrayItem[]
  heldPony: string | null
  /** текст у рядку стану під полем */
  status: string
}

export interface ViewHandlers {
  onLocation(id: string): void
  onTray(pony: string): void
  onCellHover(cell: Cell | null): void
  onCellClick(cell: Cell): void
  onRotate(): void
  onFlip(): void
  onDrop(): void
}

const STATE_LABEL: Record<TrayState, string> = {
  free: 'вільна',
  held: 'у руці',
  here: 'на полі',
  elsewhere: 'на іншій локації',
  active: 'ульта — не можна',
  missing: 'не вибита',
}

export interface LocationsView {
  render(model: ViewModel): void
  paintPreview(preview: PreviewModel | null): void
}

export function createLocationsView(handlers: ViewHandlers): LocationsView {
  const list = el<HTMLElement>('locationList')
  const tray = el<HTMLUListElement>('trayList')
  const board = el<HTMLElement>('board')
  const perks = el<HTMLUListElement>('perkList')

  el('rotateBtn').addEventListener('click', handlers.onRotate)
  el('flipBtn').addEventListener('click', handlers.onFlip)
  el('dropBtn').addEventListener('click', handlers.onDrop)

  // Поле слухаємо одним обробником на всіх клітинках.
  const cellOf = (event: Event): Cell | null => {
    const node = (event.target as HTMLElement).closest<HTMLElement>('[data-x]')
    return node ? { x: Number(node.dataset.x), y: Number(node.dataset.y) } : null
  }
  board.addEventListener('mouseover', event => handlers.onCellHover(cellOf(event)))
  board.addEventListener('mouseleave', () => handlers.onCellHover(null))
  board.addEventListener('click', event => {
    const cell = cellOf(event)
    if (cell) handlers.onCellClick(cell)
  })
  // Права кнопка миші, поки фігура в руці, — повернути її.
  board.addEventListener('contextmenu', event => {
    if (board.dataset.held !== 'true') return
    event.preventDefault()
    handlers.onRotate()
  })

  function render(model: ViewModel): void {
    paintScene(model.location)
    renderList(list, model, handlers.onLocation)
    renderTray(tray, model.tray, handlers.onTray)
    renderBoard(board, model)
    renderInfo(perks, model)
    board.dataset.held = String(model.heldPony !== null)
    el('rotateBtn').toggleAttribute('disabled', model.heldPony === null)
    el('flipBtn').toggleAttribute('disabled', model.heldPony === null)
    el('dropBtn').toggleAttribute('disabled', model.heldPony === null)
    el('statusLine').textContent = model.status
  }

  function paintPreview(preview: PreviewModel | null): void {
    board.querySelectorAll('.is-ghost, .is-ghost-bad').forEach(node => node.classList.remove('is-ghost', 'is-ghost-bad'))
    if (!preview) return
    for (const cell of preview.cells) {
      const node = board.querySelector<HTMLElement>(`[data-x="${cell.x}"][data-y="${cell.y}"]`)
      if (!node) continue // частина фігури за межами поля — просто не показуємо
      node.classList.add(preview.valid ? 'is-ghost' : 'is-ghost-bad')
      node.style.setProperty('--ghost', preview.color)
    }
  }

  return { render, paintPreview }
}

// ---------- Фон і кольори локації ----------

/** Малюнок локації — під сторінку, її колір — усім пергаментам. */
function paintScene(location: LocationDef): void {
  const shot = el<HTMLImageElement>('locShot')
  if (!shot.src.endsWith(location.image)) {
    shot.onerror = () => console.warn('Не завантажився малюнок локації:', location.image)
    shot.src = location.image
  }
  document.body.style.setProperty('--accent', location.accent)
  document.title = location.name + ' — Локації'
}

// ---------- Список локацій (ліва шухляда) ----------

function renderList(root: HTMLElement, model: ViewModel, onPick: (id: string) => void): void {
  root.replaceChildren(...locations.map(location => {
    const placed = model.board[location.id]?.length ?? 0
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'loc-item'
    button.style.setProperty('--accent', location.accent)
    button.setAttribute('aria-current', String(location.id === model.location.id))

    const title = document.createElement('span')
    title.className = 'loc-item-name'
    title.textContent = location.icon + ' ' + location.name

    const count = document.createElement('span')
    count.className = 'loc-item-count'
    count.textContent = placed > 0 ? placed + ' на полі' : 'порожньо'

    button.append(title, count)
    button.addEventListener('click', () => onPick(location.id))
    return button
  }))
}

// ---------- Список поні ----------

function renderTray(root: HTMLUListElement, items: TrayItem[], onPick: (pony: string) => void): void {
  root.replaceChildren(...items.map(item => {
    const li = document.createElement('li')
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'tray-item is-' + item.state
    button.disabled = item.state === 'active' || item.state === 'missing'
    button.style.setProperty('--fig', item.figure.color)
    button.setAttribute('aria-pressed', String(item.state === 'held'))

    const text = document.createElement('span')
    text.className = 'tray-text'
    const name = document.createElement('span')
    name.className = 'tray-name'
    name.textContent = item.pony.icon + ' ' + item.pony.name + ' ' + '★'.repeat(item.pony.rarity)
    const state = document.createElement('span')
    state.className = 'tray-state'
    state.textContent = item.placedAt && (item.state === 'elsewhere' || item.state === 'here')
      ? STATE_LABEL[item.state] + ': ' + item.placedAt
      : STATE_LABEL[item.state]
    text.append(name, state)

    button.append(miniFigure(item.figure), text)
    button.addEventListener('click', () => onPick(item.pony.id))
    li.appendChild(button)
    return li
  }))
}

/** Фігура в мініатюрі: сітка за розмірами її рамки, зайняті клітинки зафарбовано. */
function miniFigure(figure: Figure): HTMLElement {
  const width = Math.max(...figure.cells.map(cell => cell.x)) + 1
  const height = Math.max(...figure.cells.map(cell => cell.y)) + 1
  const box = document.createElement('span')
  box.className = 'mini-figure'
  box.style.setProperty('--cols', String(width))
  box.style.setProperty('--rows', String(height))
  box.setAttribute('aria-hidden', 'true')
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cell = document.createElement('span')
      cell.className = figure.cells.some(c => c.x === x && c.y === y) ? 'mini-cell is-on' : 'mini-cell'
      box.appendChild(cell)
    }
  }
  return box
}

// ---------- Поле ----------

function renderBoard(root: HTMLElement, model: ViewModel): void {
  const { location, board } = model
  const grid = gridOf(location)
  const placements = board[location.id] ?? []

  // Кому належить кожна клітинка + де «верхня ліва» клітинка фігури (там пишемо літеру).
  const owner = new Map<string, { name: string; color: string; first: boolean }>()
  for (const placement of placements) {
    const item = model.tray.find(item => item.pony.id === placement.pony)
    const name = item?.pony.name ?? ponyNameOf(placement.pony)
    placementCells(placement).forEach((cell, index) => owner.set(cell.x + ',' + cell.y, { name, color: item?.figure.color ?? '#fff', first: index === 0 }))
  }

  root.style.setProperty('--cols', String(grid.width))
  root.style.setProperty('--accent', location.accent)

  const cells: HTMLElement[] = []
  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      const kind = grid.kinds[y][x]
      const node = document.createElement('div')
      node.className = 'loc-cell is-' + kind
      node.dataset.x = String(x)
      node.dataset.y = String(y)

      const taken = owner.get(x + ',' + y)
      if (taken) {
        node.classList.add('is-filled')
        node.style.setProperty('--fig', taken.color)
        node.title = taken.name
        if (taken.first) node.textContent = taken.name.slice(0, 1)
        else if (kind === 'charge') node.textContent = '⚡'
      } else if (kind === 'charge') {
        node.textContent = '⚡'
      }
      cells.push(node)
    }
  }
  root.replaceChildren(...cells)

  const charge = chargeOf(location, placements)
  el('chargeBadge').textContent = '+' + charge + ' ⚡'
  el('locTitle').textContent = location.icon + ' ' + location.name
  el('locBlurb').textContent = location.blurb + ' Вільних клітинок: ' + usableCells(grid) + '.'
}

// ---------- Баффи ----------

function renderInfo(perkRoot: HTMLUListElement, model: ViewModel): void {
  const { location, board } = model
  const placements = board[location.id] ?? []

  perkRoot.replaceChildren(...location.perks.map(perk => {
    const state = model.tray.find(item => item.pony.id === perk.pony)
    const active = placements.some(placement => placement.pony === perk.pony)

    const li = document.createElement('li')
    li.className = active ? 'perk is-active' : 'perk'

    const head = document.createElement('div')
    head.className = 'perk-head'
    head.textContent = (state ? state.pony.icon + ' ' : '') + (state?.pony.name ?? ponyNameOf(perk.pony))
    const flag = document.createElement('span')
    flag.className = 'perk-flag'
    flag.textContent = active ? 'діє' : state?.state === 'missing' ? 'не вибита' : 'не на цьому полі'
    head.appendChild(flag)

    const body = document.createElement('div')
    body.textContent = describeBonuses(perk.bonuses)
    const note = document.createElement('div')
    note.className = 'perk-note'
    note.textContent = perk.note

    li.append(head, body, note)
    return li
  }))

  const gifts = locationBonuses(location, placements)
  el('buffSummary').textContent = describeBonuses(gifts) || 'Поки нічого — поставте поні на поле.'
  el('buffTotal').textContent = describeBonuses(boardBonuses(board)) || '—'
}
