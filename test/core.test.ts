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

  describe('збереження гаранта', () => {
    it('лічильники переживають перезавантаження сторінки', () => {
      pull.pulls = 42
      pull.pulls_4 = 6
      pull.chance = 12.5
      pull.garant = true

      const back = Pull.restore(pull.serialize())
      assert.strictEqual(back.pulls, 42)
      assert.strictEqual(back.pulls_4, 6)
      assert.strictEqual(back.chance, 12.5)
      assert.strictEqual(back.garant, true)
      assert.strictEqual(back.garant_4, false)
    })

    it('без збереження банер починається з нуля', () => {
      const fresh = Pull.restore(null)
      assert.strictEqual(fresh.pulls, 0)
      assert.strictEqual(fresh.pulls_4, 0)
      assert.strictEqual(fresh.chance, fresh.initial_chance_5)
      assert.strictEqual(fresh.garant, false)
    })

    it('зіпсоване збереження не дарує вічний гарант', () => {
      const broken = Pull.restore({
        pulls: 9000, pulls_4: -5, chance: Number.NaN,
        garant: 'так' as unknown as boolean, garant_4: undefined as unknown as boolean,
      })
      assert.strictEqual(broken.pulls, broken.hard_pity_5, 'більше за жорсткий гарант не буває')
      assert.strictEqual(broken.pulls_4, 0, 'відʼємних круток не буває')
      assert.strictEqual(broken.chance, broken.initial_chance_5)
      assert.strictEqual(broken.garant, false, 'гарант лише з true')
      assert.strictEqual(broken.garant_4, false)
    })

    it('відновлений банер і далі рахує гарант', () => {
      pull.pulls = pull.hard_pity_5 - 1
      const back = Pull.restore(pull.serialize())
      assert.strictEqual(back.pulling_5(), false, 'ще не дійшли')
      assert.strictEqual(back.pulling_5(), true, 'а тепер гарант')
    })
  })
})
