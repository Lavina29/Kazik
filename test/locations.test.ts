import assert from 'node:assert/strict'
import { describe, it } from 'mocha'
import { PonyClicker } from '../src/clicker/game/PonyClicker.js'
import {
  cellsError, gridOf, locationOfPony, orient, parseLayout, placePony, placementCells,
  sanitizeBoard, usableCells,
} from '../src/locations/board.js'
import { ALL_PERCENT_PER_CHARGE, boardBonuses, chargeOf, figureBuff, locationBonuses } from '../src/locations/buffs.js'
import { figureOf, figures } from '../src/locations/data/figures.js'
import { findLocation, locations } from '../src/locations/data/locations.js'
import type { Placement, Rotation } from '../src/locations/types.js'
import { roster } from '../src/ponies/roster.js'

const at = (pony: string, x: number, y: number, rot: Rotation = 0, flip = false): Placement => ({ pony, x, y, rot, flip })

/** Канонічний вигляд фігури: найменший рядок серед усіх 8 поворотів/віддзеркалень. */
function canon(pony: string): string {
  const figure = figureOf(pony)!
  const variants: string[] = []
  for (const flip of [false, true]) {
    for (const rot of [0, 1, 2, 3] as Rotation[]) {
      variants.push(orient(figure.cells, rot, flip).map(cell => cell.x + ',' + cell.y).join(';'))
    }
  }
  return variants.sort()[0]
}

describe('фігури поні', () => {
  it('кожна поні з roster.ts має фігуру, і зайвих фігур немає', () => {
    assert.deepEqual(figures.map(figure => figure.pony).sort(), roster.map(pony => pony.name).sort())
  })

  it('фігури унікальні, навіть після поворотів і віддзеркалення', () => {
    const shapes = figures.map(figure => canon(figure.pony))
    assert.equal(new Set(shapes).size, shapes.length)
  })

  it('кольори фігур теж різні', () => {
    assert.equal(new Set(figures.map(figure => figure.color)).size, figures.length)
  })

  it('5★ — п\'ять клітинок, 4★ — чотири', () => {
    for (const pony of roster) {
      assert.equal(figureOf(pony.name)!.cells.length, pony.rarity === 5 ? 5 : 4, pony.name)
    }
  })
})

describe('орієнтація фігури', () => {
  it('поворот зсувається до (0, 0) і зберігає кількість клітинок', () => {
    const cells = figureOf('Ribbon Star')!.cells
    for (const rot of [0, 1, 2, 3] as Rotation[]) {
      const turned = orient(cells, rot, false)
      assert.equal(turned.length, cells.length)
      assert.equal(Math.min(...turned.map(cell => cell.x)), 0)
      assert.equal(Math.min(...turned.map(cell => cell.y)), 0)
    }
  })



  it('віддзеркалення міняє несиметричну фігуру', () => {
    const cells = figureOf('Candy Cloud')!.cells
    assert.notDeepEqual(orient(cells, 0, false), orient(cells, 0, true))
  })
})

describe('поле', () => {
  it('розмітка розбирається в сітку', () => {
    const grid = parseLayout(['#X*', '###'])
    assert.equal(grid.width, 3)
    assert.equal(grid.height, 2)
    assert.deepEqual(grid.kinds[0], ['free', 'blocked', 'charge'])
    assert.equal(usableCells(grid), 5)
  })

  it('усі рядки в кожній локації однакової довжини, а даних достатньо', () => {
    for (const location of locations) {
      assert.ok(new Set(location.layout.map(row => row.length)).size === 1, location.id)
      assert.ok(usableCells(gridOf(location)) >= 12, location.id)
    }
  })

  it('локації мають унікальні id, особливі поні існують у roster.ts', () => {
    assert.equal(new Set(locations.map(location => location.id)).size, locations.length)
    const names = new Set(roster.map(pony => pony.name))
    for (const location of locations) {
      for (const perk of location.perks) assert.ok(names.has(perk.pony), location.id + ': ' + perk.pony)
    }
  })

  it('кожна фігура влазить хоч кудись на кожній локації', () => {
    for (const location of locations) {
      const grid = gridOf(location)
      for (const figure of figures) {
        let fits = false
        for (const flip of [false, true]) for (const rot of [0, 1, 2, 3] as Rotation[]) {
          for (let y = -3; y < grid.height && !fits; y++) for (let x = -3; x < grid.width && !fits; x++) {
            fits = cellsError(grid, placementCells(at(figure.pony, x, y, rot, flip)), []) === null
          }
        }
        assert.ok(fits, location.id + ' / ' + figure.pony)
      }
    }
  })

  it('фігура ставиться, якщо клітинки вільні', () => {
    const result = placePony({}, 'ponyville', at('Feather Song', 0, 2), null)
    assert.ok(result.ok)
    if (result.ok) assert.equal(locationOfPony(result.board, 'Feather Song'), 'ponyville')
  })

  it('не ставиться на заблоковану клітинку, за межі поля й на іншу фігуру', () => {
    // у Понівілі (2, 0) заблокована
    const blocked = placePony({}, 'ponyville', at('Feather Song', 1, 0), null)
    assert.deepEqual(blocked, { ok: false, reason: 'blocked' })

    const outside = placePony({}, 'ponyville', at('Feather Song', 5, 5), null)
    assert.deepEqual(outside, { ok: false, reason: 'out-of-bounds' })

    const first = placePony({}, 'ponyville', at('Feather Song', 0, 2), null)
    assert.ok(first.ok)
    if (first.ok) {
      const overlap = placePony(first.board, 'ponyville', at('Velvet Rose', 0, 1, 0), null)
      assert.deepEqual(overlap, { ok: false, reason: 'overlap' })
    }
  })

  it('невідома локація й поні без фігури відхиляються', () => {
    assert.deepEqual(placePony({}, 'nowhere', at('Feather Song', 0, 0), null), { ok: false, reason: 'unknown-location' })
    assert.deepEqual(placePony({}, 'ponyville', at('Nobody', 0, 0), null), { ok: false, reason: 'unknown-pony' })
  })

  it('поні з ульти на поле не ставиться', () => {
    assert.deepEqual(placePony({}, 'ponyville', at('Feather Song', 0, 2), 'Feather Song'), { ok: false, reason: 'active-pony' })
  })

  it('переставляння: стара позиція зникає лише коли нова вдала', () => {
    const first = placePony({}, 'ponyville', at('Feather Song', 0, 2), null)
    assert.ok(first.ok)
    if (!first.ok) return

    const moved = placePony(first.board, 'canterlot', at('Feather Song', 0, 0), null)
    assert.ok(moved.ok)
    if (moved.ok) {
      assert.equal(locationOfPony(moved.board, 'Feather Song'), 'canterlot')
      assert.equal(moved.board.ponyville, undefined)
    }

    // невдале переставляння (заблоковано) — стара позиція лишається
    const bad = placePony(first.board, 'canterlot', at('Feather Song', 3, 1), null)
    assert.equal(bad.ok, false)
    assert.equal(locationOfPony(first.board, 'Feather Song'), 'ponyville')
  })
})

describe('баффи поля', () => {
  const ponyville = findLocation('ponyville')!

  it('поні на полі дає звичайний бафф за класом і рідкістю', () => {
    const board = placePony({}, 'canterlot', at('Candy Cloud', 0, 0), null)
    assert.ok(board.ok)
    if (!board.ok) return
    const bonuses = boardBonuses(board.board)
    assert.ok(bonuses.allPercent > 0)
    assert.ok(bonuses.sparkLuck > 0)
  })

  it('особлива поні на своїй локації дає більше, ніж на чужій', () => {
    const home = placePony({}, 'sweet-apple-acres', at('Honey Drizzle', 0, 0), null)
    const away = placePony({}, 'canterlot', at('Honey Drizzle', 1, 0), null)
    assert.ok(home.ok && away.ok)
    if (!home.ok || !away.ok) return
    assert.ok(boardBonuses(home.board).perSecond > boardBonuses(away.board).perSecond)
  })

  it('заряд ⚡ рахується з накритих клітинок і додається до всіх бітсів', () => {
    // у Понівілі (1, 1) і (4, 2) — клітинки із зарядом
    const placements = [at('Feather Song', 0, 1)] // накриває (0,1),(1,1),(0,2),(1,2)
    assert.equal(chargeOf(ponyville, placements), 0.5)
    const withCharge = locationBonuses(ponyville, placements)
    const base = figureBuff(roster.find(pony => pony.name === 'Feather Song')!)
    assert.ok(Math.abs(withCharge.allPercent - 0.5 * ALL_PERCENT_PER_CHARGE) < 1e-9)
    assert.equal(withCharge.perSecond, base.perSecond)
  })

  it('порожнє поле нічого не дає', () => {
    assert.equal(boardBonuses({}).allPercent, 0)
  })
})

describe('поле в грі', () => {
  it('баффи входять у постійні бонуси гри', () => {
    const game = new PonyClicker()
    const before = game.bonuses.perHoof
    assert.ok(game.placeOnBoard('cloudsdale', at('Berry Braid', 1, 1)).ok)
    assert.ok(game.bonuses.perHoof > before)
    assert.ok(game.removeFromBoard('Berry Braid'))
    assert.equal(game.bonuses.perHoof, before)
  })

  it('поні з ульти не можна поставити на поле', () => {
    const game = new PonyClicker()
    game.setCharacter('Velvet Rose')
    const result = game.placeOnBoard('ponyville', at('Velvet Rose', 0, 2))
    assert.deepEqual(result, { ok: false, reason: 'active-pony' })
  })

  it('поні з поля не можна обрати для ульти', () => {
    const game = new PonyClicker()
    assert.ok(game.placeOnBoard('ponyville', at('Velvet Rose', 0, 1, 0)).ok)
    assert.equal(game.setCharacter('Velvet Rose'), false)
    assert.notEqual(game.characterName, 'Velvet Rose')
    game.removeFromBoard('Velvet Rose')
    assert.equal(game.setCharacter('Velvet Rose'), true)
  })

  it('розстановка переживає збереження й завантаження', () => {
    const game = new PonyClicker()
    game.placeOnBoard('crystal-empire', at('Fallenstar', 0, 0, 1))
    const copy = new PonyClicker()
    copy.loadState(JSON.parse(JSON.stringify(game.serialize())))
    assert.equal(copy.placedLocation('Fallenstar'), 'crystal-empire')
    assert.equal(copy.bonuses.allPercent, game.bonuses.allPercent)
  })

  it('старе збереження без поля завантажується з порожнім полем', () => {
    const game = new PonyClicker()
    const state: Record<string, unknown> = { ...game.serialize() }
    delete state.board
    game.loadState(state)
    assert.deepEqual(game.board, {})
  })

  it('зіпсована розстановка зі збереження чиститься', () => {
    const board = sanitizeBoard({
      ponyville: [
        at('Feather Song', 0, 2),
        at('Feather Song', 3, 3),     // дубль: одна поні — одне місце
        at('Velvet Rose', 1, 0),     // заблокована клітинка
        { pony: 'Fallenstar', x: 'a', y: 0, rot: 0, flip: false },
        { pony: 'Honey Drizzle', x: 0, y: 0, rot: 7, flip: false },
      ],
      nowhere: [at('Berry Braid', 0, 0)],
    }, null)
    assert.deepEqual(Object.keys(board), ['ponyville'])
    assert.equal(board.ponyville.length, 1)
    assert.equal(board.ponyville[0].pony, 'Feather Song')
  })

  it('якщо в збереженні поні з ульти стоїть на полі — її знімають із поля', () => {
    const game = new PonyClicker()
    game.loadState({ characterName: 'Velvet Rose', board: { ponyville: [at('Velvet Rose', 0, 2)] } })
    assert.equal(game.placedLocation('Velvet Rose'), null)
  })
})
