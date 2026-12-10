import assert from "node:assert"
import { Pony } from '../src/ponies/pony.js'
import { EarthPony, Pegasus, Unicorn } from '../src/ponies/kinds.js'
import { roster } from '../src/ponies/roster.js' // поні мають бути зареєстровані

describe('Pony', () => {
    let char: Pony[]

    beforeEach(() => {
        char = []
    })

    it('find 5 star pony', () => {
        char = Pony.findByRarity(5)
        for (const person of char) {
            assert.strictEqual(person.rarity, 5)
        }
    })

    it('find 4 star pony', () => {
        char = Pony.findByRarity(4)
        for (const person of char) {
            assert.strictEqual(person.rarity, 4)
        }
    })

    it('find standart pony', () => {
        char = Pony.findStandard(Pony.all)
        for (const person of char) {
            assert.strictEqual(person.standart, true)
        }
    })

    it('find not a standart pony', () => {
        char = Pony.findNonStandard(Pony.all)
        for (const person of char) {
            assert.strictEqual(person.standart, false)
        }
    })

    it('кожна поні належить одному з трьох класів', () => {
        for (const pony of roster) {
            assert.ok(pony instanceof EarthPony || pony instanceof Pegasus || pony instanceof Unicorn,
                pony.name + ' не земна, не пегас і не єдиноріг')
        }
    })

    it('пошук за класом віддає лише поні цього класу', () => {
        for (const pony of Pony.findByKind('unicorn')) {
            assert.strictEqual(pony.kind, 'unicorn')
            assert.ok(pony instanceof Unicorn)
        }
        assert.ok(Pony.findByKind('earth').length > 0)
        assert.ok(Pony.findByKind('pegasus').length > 0)
    })

    it('поні знаходиться за іменем', () => {
        assert.strictEqual(Pony.findByName('Fallenstar')?.kind, 'unicorn')
        assert.strictEqual(Pony.findByName('Такої немає'), undefined)
    })

    it('кожна поні заповнила контракт: одна ульта й пасивки', () => {
        for (const pony of roster) {
            const { ultimate, passives } = pony.skills
            assert.ok(ultimate.id.length > 0, pony.name + ': ульта без id')
            assert.ok(ultimate.durationSec > 0, pony.name + ': ульта без тривалості')
            assert.ok(ultimate.energyCost > 0, pony.name + ': ульта без ціни в енергії')
            assert.ok(Object.keys(ultimate.bonuses).length > 0, pony.name + ': ульта нічого не дає')
            assert.ok(passives.length > 0, pony.name + ': немає жодної пасивки')
        }
    })

    it('id навичок не повторюються', () => {
        const ids = roster.flatMap(pony => [pony.skills.ultimate.id, ...pony.skills.passives.map(p => p.id)])
        assert.strictEqual(new Set(ids).size, ids.length)
    })
})
