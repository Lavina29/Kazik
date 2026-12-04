import assert from 'node:assert'
import { Pull } from '../src/gacha/core.js'

describe('Pull', () => {
  let pull: Pull

  beforeEach(() => {
    pull = new Pull()
  })

  it('randomaser', () => {
    assert.ok(pull.random(0, 10000) <= 10000 && pull.random(0, 10000) >= 0, "the number is not plural" )
  })

  it('hadr garant for 5 star character', () => {
    pull.pulls = 90 
    assert.strictEqual(pull.pulling_5(), true) 
  }) 

  it('clear pull counter', () => {
    pull.pulls = 90 
    pull.pulling_5() 
    assert.strictEqual(pull.pulls, 0) 
  }) 

  it('hadr garant for 4 star character', () => {
    pull.pulls_4 = 10 
    assert.strictEqual(pull.pulling_4(), true) 
  }) 

  it('clear pull for 4 star char garant counter', () => {
    pull.pulls_4 = 10 
    pull.pulling_4() 
    assert.strictEqual(pull.pulls_4, 0) 
  }) 

  it('return to inital chance', () => {
    pull.pulls = 90 
    pull.pulling_5() 
    assert.strictEqual(pull.chance, pull.initial_chance_5) 
  }) 
}) 