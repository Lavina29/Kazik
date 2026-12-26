/* Повторна поні дає «свій» матеріал — той, яким качають саме її. */

import { strict as assert } from 'node:assert'
import { DUPLICATE_AMOUNT, duplicateGift } from '../src/gacha/duplicates.js'
import { materialFor } from '../src/materials/catalog.js'
import { plural } from '../src/shared/format.js'
import { Pony } from '../src/ponies/pony.js'
import { roster } from '../src/ponies/roster.js'

describe('повторки', () => {
  it('дають матеріал того ж класу й тієї ж рідкості, що й поні', () => {
    for (const pony of roster) {
      const gift = duplicateGift(pony)
      assert.equal(gift.material.id, materialFor(pony.kind, pony.rarity).id)
      assert.equal(gift.material.rarity, pony.rarity)
      assert.equal(gift.material.kind, pony.kind)
    }
  })

  it('п\'ятизіркова повторка дає рівно на її ульту', () => {
    const five = roster.find(pony => pony.rarity === 5)
    assert.ok(five, 'у ростері має бути 5★ поні')
    assert.equal(duplicateGift(five).amount, five.skills.ultimate.cost.amount)
  })

  it('чотиризіркова дає менше за п\'ятизіркову — вона випадає частіше', () => {
    assert.ok(DUPLICATE_AMOUNT[4] < DUPLICATE_AMOUNT[5])
  })

  it('кожна поні з ростера має свій матеріал — жодна не лишиться без подарунка', () => {
    for (const pony of Pony.all) assert.ok(duplicateGift(pony).amount > 0)
  })
})

describe('відмінювання', () => {
  it('рахує камінці живою мовою', () => {
    const word = (n: number): string => `${n} ${plural(n, 'камінець', 'камінці', 'камінців')}`
    assert.equal(word(1), '1 камінець')
    assert.equal(word(3), '3 камінці')
    assert.equal(word(5), '5 камінців')
    assert.equal(word(11), '11 камінців')
    assert.equal(word(14), '14 камінців')
    assert.equal(word(21), '21 камінець')
    assert.equal(word(22), '22 камінці')
    assert.equal(word(112), '112 камінців')
  })
})
