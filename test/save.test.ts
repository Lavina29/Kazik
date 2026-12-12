/* Збереження між сторінками. Сторінок у грі чотири, і кожна тримає свою
   копію стану — саме на цьому колись згорав гарант: сторінка, яку браузер
   підняв із кеша кнопкою «Назад», дописувала свою стару копію поверх того,
   що зробили на банері. Тут це перевіряється на справжніх подіях. */

import assert from 'node:assert'
import { PonyClicker } from '../src/clicker/game/PonyClicker.js'
import { SAVE_KEY } from '../src/clicker/config.js'
import { watchForeignSaves } from '../src/clicker/save.js'
import type { PityState } from '../src/gacha/core.js'

/** Мінімальні window і localStorage — рівно те, чим користується save.ts. */
function fakeBrowser(): { fire(type: string, event?: Record<string, unknown>): void; write(json: string): void } {
  const listeners = new Map<string, ((event: unknown) => void)[]>()
  const store = new Map<string, string>()

  Object.assign(globalThis, {
    window: {
      addEventListener(type: string, listener: (event: unknown) => void) {
        listeners.set(type, [...(listeners.get(type) ?? []), listener])
      },
    },
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    },
  })

  return {
    fire(type, event = {}) { for (const listener of listeners.get(type) ?? []) listener(event) },
    write(json) { store.set(SAVE_KEY, json) },
  }
}

const pity: PityState = { pulls: 42, pulls_4: 3, chance: 0.6, garant: true, garant_4: false }

/** Стан, який нібито щойно записала сторінка банера. */
const fromBaner = (updatedAt: number) =>
  JSON.stringify({ ...new PonyClicker().serialize(), pity, updatedAt })

describe('збереження між сторінками', () => {
  let browser: ReturnType<typeof fakeBrowser>

  beforeEach(() => { browser = fakeBrowser() })
  // Підробки глобальні, тому прибираємо за собою: іншим тестам вони ні до чого.
  after(() => {
    delete (globalThis as Record<string, unknown>).window
    delete (globalThis as Record<string, unknown>).localStorage
  })

  it('сторінка з кеша браузера підхоплює свіжіший стан, а не затирає його', () => {
    const game = new PonyClicker()
    game.updatedAt = 100 // ця сторінка пам'ятає стан, якому вже є чим поступитись
    watchForeignSaves(game)

    browser.write(fromBaner(500)) // банер накрутив гарант уже після неї
    browser.fire('pageshow', { persisted: true })

    assert.deepStrictEqual(game.pity, pity, 'гарант з банера лишився')
    assert.strictEqual(game.updatedAt, 500)
  })

  it('те саме для сусідньої вкладки — через подію storage', () => {
    const game = new PonyClicker()
    game.updatedAt = 100
    watchForeignSaves(game)

    browser.write(fromBaner(500))
    browser.fire('storage', { key: SAVE_KEY })

    assert.deepStrictEqual(game.pity, pity)
  })

  it('чужий ключ у сховищі не чіпаємо', () => {
    const game = new PonyClicker()
    game.updatedAt = 100
    watchForeignSaves(game)

    browser.write(fromBaner(500))
    browser.fire('storage', { key: 'ponyPullHistory_v1' })

    assert.strictEqual(game.pity, null)
  })

  it('старіший запис не відкочує те, що зробили тут', () => {
    const game = new PonyClicker()
    game.setPity({ ...pity, pulls: 80 })
    const mine = game.updatedAt

    watchForeignSaves(game)
    browser.write(fromBaner(mine - 1000)) // хтось зберігся раніше за нас
    browser.fire('pageshow', { persisted: true })

    assert.strictEqual(game.pity?.pulls, 80, 'наш гарант лишився наш')
    assert.strictEqual(game.updatedAt, mine)
  })

  it('звичайне відкриття сторінки (не з кеша) нічого не перечитує', () => {
    const game = new PonyClicker()
    game.updatedAt = 100
    watchForeignSaves(game)

    browser.write(fromBaner(500))
    browser.fire('pageshow', { persisted: false })

    assert.strictEqual(game.pity, null)
  })

  it('кожна зміна стану позначається часом — інакше свіжість не порахувати', () => {
    const game = new PonyClicker()
    assert.strictEqual(game.serialize().updatedAt, 0, 'нова гра ще нічого не писала')

    game.setPity(pity)
    assert.ok(game.serialize().updatedAt > 0)

    const copy = new PonyClicker()
    copy.loadState(game.serialize())
    assert.strictEqual(copy.updatedAt, game.updatedAt, 'час переживає збереження')
    assert.deepStrictEqual(copy.pity, pity)
  })
})
