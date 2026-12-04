import assert from "node:assert"
import { Character } from '../src/gacha/char.js'
import '../src/gacha/roster.js' // персонажі мають бути зареєстровані

describe('Charactre', () => {
    let char: Character[]

    beforeEach(() => {
        char = []
    })

    it('find 5 star char', () => {
        char = Character.findByRarity(5)
        for(const person of char){
            assert.strictEqual(person.raryti, 5)
        }
    })

    it('find 4 star char', () => {
        char = Character.findByRarity(4)
        for(const person of char){
            assert.strictEqual(person.raryti, 4)
        }
    })

    it('find standart char', () => {
        char = Character.findStandardChar(Character.all)
        for(const person of char){
            assert.strictEqual(person.standart, true)
        }
    })

    it('find not a standart char', () => {
        char = Character.findNonStandartChar(Character.all)
        for(const person of char){
            assert.strictEqual(person.standart, false)
        }
    })
})