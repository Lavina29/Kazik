/* Перейменування складу не має коштувати гравцю нічого.
   Тут перевіряємо, що збереження й історія зі старими іменами
   читаються так само, як із постійними id. */

import assert from 'node:assert'
import { PonyClicker } from '../src/clicker/game/PonyClicker.js'
import { buildCollection, historyStats } from '../src/history/collection.js'
import { parseRecords } from '../src/history/parse.js'
import { formerNames, ponyIdOf, pullIdOf, skillIdOf } from '../src/ponies/legacy.js'
import { Pony } from '../src/ponies/pony.js'
import { roster, STARTER_PONY_ID } from '../src/ponies/roster.js'

describe('старі імена поні', () => {
  describe('ponyIdOf', () => {
    it('перше ім\'я складу стає постійним id', () => {
      assert.strictEqual(ponyIdOf('Artem'), 'honey')
      assert.strictEqual(ponyIdOf('Mari'), 'fallenstar')
      assert.strictEqual(ponyIdOf('Misha'), 'velvet')
    })

    it('теперішній підпис теж розуміється', () => {
      assert.strictEqual(ponyIdOf('Honey Drizzle'), 'honey')
    })

    it('сам id лишається собою', () => {
      for (const pony of roster) assert.strictEqual(ponyIdOf(pony.id), pony.id)
    })

    it('безкласова Поняшка стає стартовою поні', () => {
      assert.strictEqual(ponyIdOf('Поняшка'), STARTER_PONY_ID)
      assert.strictEqual(ponyIdOf('ponyashka'), STARTER_PONY_ID)
    })

    it('невідоме лишаємо як є — краще показати, ніж стерти', () => {
      assert.strictEqual(ponyIdOf('Хтось Невідомий'), 'Хтось Невідомий')
    })

    it('у кожної перейменованої поні є id, що існує в ростері', () => {
      for (const name of ['Mari', 'Artem', 'German', 'Mykola', 'Mykyta', 'Tyhin', 'Georgiy', 'Misha']) {
        assert.ok(Pony.findById(ponyIdOf(name)), name)
      }
    })
  })

  describe('skillIdOf', () => {
    it('початок id вузла міняється разом з поні', () => {
      assert.strictEqual(skillIdOf('artem.ult'), 'honey.ult')
      assert.strictEqual(skillIdOf('mykyta.spark'), 'candy.spark')
    })

    it('чужі гілки не чіпаємо', () => {
      assert.strictEqual(skillIdOf('harmony.honesty'), 'harmony.honesty')
      assert.strictEqual(skillIdOf('earth.roots'), 'earth.roots')
      assert.strictEqual(skillIdOf('honey.ult'), 'honey.ult')
    })
  })

  describe('історія круток', () => {
    it('старий запис із іменем читається як запис з id', () => {
      const text = JSON.stringify([
        { at: 1, name: 'Artem', rarity: 5, standart: true },
        { at: 2, name: 'Mari', rarity: 5, standart: false },
      ])
      assert.deepStrictEqual(parseRecords(text).map(record => record.id), ['honey', 'fallenstar'])
    })

    it('вибитий колись Artem зараховується Honey Drizzle', () => {
      const records = parseRecords(JSON.stringify([{ at: 1, name: 'Artem', rarity: 5, standart: true }]))
      const honey = buildCollection(records).find(entry => entry.id === 'honey')
      assert.strictEqual(honey?.name, 'Honey Drizzle')
      assert.strictEqual(honey?.count, 1)
      assert.strictEqual(historyStats(records).collected, 1)
    })

    it('матеріал 3★ зі старим підписом стає id матеріалу', () => {
      assert.strictEqual(pullIdOf('Хмарне перо', 3), 'cloudFeather')
      assert.strictEqual(pullIdOf('cloudFeather', 3), 'cloudFeather')
    })
  })

  describe('збереження клікера', () => {
    it('обрана поні зі старим іменем лишається обраною', () => {
      const game = new PonyClicker()
      game.loadState({ characterName: 'Artem' } as never)
      assert.strictEqual(game.characterId, 'honey')
      assert.strictEqual(game.pony?.name, 'Honey Drizzle')
    })

    it('куплені вузли старої гілки не пропадають', () => {
      const game = new PonyClicker()
      game.loadState({ characterName: 'Artem', skillLevels: { 'artem.ult': 1, 'artem.hooves': 1 } } as never)
      assert.strictEqual(game.skillLevel('honey.ult'), 1)
      assert.strictEqual(game.skillLevel('honey.hooves'), 1)
    })

    it('поні на полі локації лишається на місці', () => {
      const game = new PonyClicker()
      game.loadState({ board: { ponyville: [{ pony: 'Tyhin', x: 0, y: 2, rot: 0, flip: false }] } } as never)
      assert.strictEqual(game.placedLocation('feather'), 'ponyville')
    })

    it('увімкнена ульта зі старим іменем не гасне', () => {
      const game = new PonyClicker()
      game.loadState({
        characterName: 'Artem',
        skillLevels: { 'artem.ult': 1 },
        activeUlt: { pony: 'Artem', until: Date.now() + 60_000 },
      } as never)
      assert.strictEqual(game.getActiveUlt()?.id, 'honey.ult')
    })

    it('збереження з новими id читається без змін', () => {
      const game = new PonyClicker()
      game.setCharacter('honey')
      const copy = new PonyClicker()
      copy.loadState(game.serialize())
      assert.strictEqual(copy.characterId, 'honey')
    })
  })

  describe('formerNames', () => {
    it('каже, ким поні була раніше', () => {
      assert.deepStrictEqual(formerNames('honey'), ['Artem'])
    })

    it('у стартової поні своє колишнє ім\'я, а не «Поняшка»', () => {
      assert.deepStrictEqual(formerNames(STARTER_PONY_ID), ['Georgiy'])
    })
  })
})
