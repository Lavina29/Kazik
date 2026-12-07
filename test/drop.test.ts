import assert from 'node:assert'
import { drop, ponyOf } from '../src/gacha/drop.js'
import { Pull } from '../src/gacha/core.js'


describe('drop', () => {
    let pull: Pull

    beforeEach(() => {
        pull = new Pull
    })

    describe('5 star', () => {
        beforeEach(() => {
            pull.pulling_5 = () => true
        })

        it('50/50 and drop baner char', () => {
            pull.random = (min, max) => max
            const res = drop(pull)
            assert.strictEqual(res.kind, 'pony')
            assert.strictEqual(ponyOf(res)?.rarity, 5)
            assert.strictEqual(ponyOf(res)?.standart, false)
            assert.strictEqual(pull.garant, false)
        })

        it('50/50 and drop stand char', () => {
            pull.random = (min, max) => min
            const res = drop(pull)
            assert.strictEqual(res.kind, 'pony')
            assert.strictEqual(ponyOf(res)?.rarity, 5)
            assert.strictEqual(ponyOf(res)?.standart, true)
            assert.strictEqual(pull.garant, true)
        })
    })

    describe('3 star', () => {
        it('без поні крутка дає матеріал прокачки', () => {
            pull.pulling_5 = () => false
            pull.pulling_4 = () => false

            const res = drop(pull)
            assert.strictEqual(res.kind, 'material')
            assert.strictEqual(ponyOf(res), undefined)
            if (res.kind === 'material') {
                assert.ok(res.amount > 0)
                assert.ok(res.material.id.length > 0)
            }
        })
    })
})
