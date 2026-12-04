import assert from 'node:assert'
import { drop } from '../src/gacha/baner.js'
import { Pull } from '../src/gacha/core.js'
import { Character } from '../src/gacha/char.js'


describe('baner', () => {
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
            assert.strictEqual(res?.raryti, 5)
            assert.strictEqual(res?.standart, false)
            assert.strictEqual(pull.garant, false)
        })

        it('50/50 and drop stand char', () => {
            pull.random = (min, max) => min
            const res = drop(pull)
            assert.strictEqual(res?.raryti, 5)
            assert.strictEqual(res?.standart, true)
            assert.strictEqual(pull.garant, true)
        })
    })
})