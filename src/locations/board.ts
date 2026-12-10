/* Правила поля: повороти фігур, чи влазить фігура, постановка й зняття.
   Чисті функції без стану й без DOM — розстановка (BoardState) завжди
   створюється нова, стара не змінюється. */

import { ponyIdOf } from '../ponies/legacy.js'
import { figureOf } from './data/figures.js'
import { findLocation, locations } from './data/locations.js'
import type { BoardState, Cell, CellKind, Grid, LocationDef, PlaceError, PlaceResult, Placement, Rotation } from './types.js'

const KIND_OF_CHAR: Record<string, CellKind> = { '#': 'free', 'X': 'blocked', '*': 'charge' }

/** Розмітка локації -> сітка клітинок. Невідомий символ вважаємо заблокованим. */
export function parseLayout(layout: readonly string[]): Grid {
  const kinds = layout.map(row => [...row].map(char => KIND_OF_CHAR[char] ?? 'blocked'))
  return { width: Math.max(0, ...layout.map(row => row.length)), height: layout.length, kinds }
}

const gridCache = new Map<string, Grid>()

/** Сітка локації (розбирається один раз). */
export function gridOf(location: LocationDef): Grid {
  let grid = gridCache.get(location.id)
  if (!grid) {
    grid = parseLayout(location.layout)
    gridCache.set(location.id, grid)
  }
  return grid
}

/** Скільки клітинок поля взагалі можна зайняти. */
export const usableCells = (grid: Grid): number =>
  grid.kinds.reduce((sum, row) => sum + row.filter(kind => kind !== 'blocked').length, 0)

/**
 * Повернута фігура: спершу віддзеркалення, потім rot поворотів на 90° за
 * годинниковою стрілкою. Результат зсунуто до (0, 0) і впорядковано
 * за рядками — перша клітинка завжди «верхня ліва».
 */
export function orient(cells: readonly Cell[], rot: Rotation, flip: boolean): Cell[] {
  let result = cells.map(cell => ({ x: flip ? -cell.x : cell.x, y: cell.y }))
  for (let turn = 0; turn < rot; turn++) result = result.map(cell => ({ x: -cell.y, y: cell.x }))

  const minX = Math.min(...result.map(cell => cell.x))
  const minY = Math.min(...result.map(cell => cell.y))
  return result
    .map(cell => ({ x: cell.x - minX, y: cell.y - minY }))
    .sort((a, b) => a.y - b.y || a.x - b.x)
}

/** Абсолютні клітинки поля, які займає розставлена поні. Порожньо, якщо фігури немає. */
export function placementCells(placement: Placement): Cell[] {
  const figure = figureOf(placement.pony)
  if (!figure) return []
  return orient(figure.cells, placement.rot, placement.flip)
    .map(cell => ({ x: cell.x + placement.x, y: cell.y + placement.y }))
}

const keyOf = (cell: Cell): string => cell.x + ',' + cell.y

/** Чому ці клітинки не можна зайняти на цьому полі (null — можна). */
export function cellsError(grid: Grid, cells: readonly Cell[], others: readonly Placement[]): PlaceError | null {
  const taken = new Set(others.flatMap(placementCells).map(keyOf))
  for (const cell of cells) {
    const kind = grid.kinds[cell.y]?.[cell.x]
    if (kind === undefined) return 'out-of-bounds'
    if (kind === 'blocked') return 'blocked'
    if (taken.has(keyOf(cell))) return 'overlap'
  }
  return null
}

/** Кому на цьому полі належить клітинка (undefined — нікому). */
export function placementAt(placements: readonly Placement[], cell: Cell): Placement | undefined {
  return placements.find(placement => placementCells(placement).some(c => c.x === cell.x && c.y === cell.y))
}

/** На якій локації стоїть поні; null — ніде. */
export function locationOfPony(board: BoardState, pony: string): string | null {
  for (const [locationId, placements] of Object.entries(board)) {
    if (placements.some(placement => placement.pony === pony)) return locationId
  }
  return null
}

/** Розстановка без цієї поні (якщо вона стояла деінде — її там більше немає). */
export function withoutPony(board: BoardState, pony: string): BoardState {
  const next: BoardState = {}
  for (const [locationId, placements] of Object.entries(board)) {
    const kept = placements.filter(placement => placement.pony !== pony)
    if (kept.length > 0) next[locationId] = kept
  }
  return next
}

/**
 * Поставити поні на локацію. Якщо вона вже стояла деінде (чи тут же) —
 * це переставляння: стара позиція зникає, але лише коли нова вдала.
 *
 * activePony — поні, чия ульта зараз у грі: її ставити не можна.
 */
export function placePony(board: BoardState, locationId: string, placement: Placement, activePony: string | null): PlaceResult {
  const location = findLocation(locationId)
  if (!location) return fail('unknown-location')
  if (!figureOf(placement.pony)) return fail('unknown-pony')
  if (placement.pony === activePony) return fail('active-pony')

  const cleared = withoutPony(board, placement.pony)
  const error = cellsError(gridOf(location), placementCells(placement), cleared[locationId] ?? [])
  if (error) return fail(error)

  return { ok: true, board: { ...cleared, [locationId]: [...(cleared[locationId] ?? []), placement] } }
}

const fail = (reason: PlaceError): PlaceResult => ({ ok: false, reason })

/**
 * Привести розстановку зі збереження до правди: невідомі локації й поні,
 * фігури поза полем, на заблокованих клітинках, що перекриваються, дублікати
 * та активна поні — усе це тихо відкидається, решта лишається.
 */
export function sanitizeBoard(raw: unknown, activePony: string | null): BoardState {
  let board: BoardState = {}
  if (!raw || typeof raw !== 'object') return board

  for (const location of locations) {
    const saved = (raw as Record<string, unknown>)[location.id]
    if (!Array.isArray(saved)) continue
    for (const item of saved) {
      const placement = readPlacement(item)
      if (!placement) continue
      if (locationOfPony(board, placement.pony) !== null) continue // одна поні — одне місце
      const result = placePony(board, location.id, placement, activePony)
      if (result.ok) board = result.board
    }
  }
  return board
}

function readPlacement(item: unknown): Placement | null {
  if (!item || typeof item !== 'object') return null
  const { pony, x, y, rot, flip } = item as Record<string, unknown>
  if (typeof pony !== 'string') return null
  if (!Number.isInteger(x) || !Number.isInteger(y)) return null
  if (rot !== 0 && rot !== 1 && rot !== 2 && rot !== 3) return null
  // У старих збереженнях тут лежало ім'я поні, а не id.
  return { pony: ponyIdOf(pony), x: x as number, y: y as number, rot, flip: flip === true }
}

/** Текст помилки для гравця. */
export const placeErrorText: Record<PlaceError, string> = {
  'unknown-location': 'Такої локації немає.',
  'unknown-pony': 'Для цієї поні ще немає фігури.',
  'active-pony': 'Поні, чия ульта зараз у грі, на поле не ставиться.',
  'out-of-bounds': 'Фігура виходить за межі поля.',
  'blocked': 'Тут заблокована клітинка.',
  'overlap': 'Тут уже стоїть інша фігура.',
}
