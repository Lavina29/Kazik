import assert from 'node:assert'
import { PonyClicker } from '../src/clicker/game/PonyClicker.js'
import { startPassiveIncome } from '../src/clicker/game/loop.js'
import { TICK_MS } from '../src/clicker/config.js'

/** Гра з пекарнею: +1 бітс щосекунди й без випадковості. */
function bakeryGame(): PonyClicker {
  const game = new PonyClicker({ random: () => 1 })
  game.bitsPurse = 1000
  game.buyUpgrade('appleOrchard')
  return game
}

describe('пасивний дохід', () => {
  it('passiveSecond каже, скільки намайнув', () => {
    const game = bakeryGame()
    const before = game.bitsPurse

    const gained = game.passiveSecond()
    assert.strictEqual(gained, 1)
    assert.strictEqual(game.bitsPurse, before + 1)
  })

  it('без пасивного доходу повертає нуль', () => {
    const game = new PonyClicker({ random: () => 1 })
    assert.strictEqual(game.passiveSecond(), 0)
  })

  it('намайноване прилітає в onGain — одним числом на тік', async function () {
    this.timeout(5000)
    const game = bakeryGame()
    const gains: number[] = []

    const stop = startPassiveIncome(game, () => {}, amount => gains.push(amount))
    await new Promise(resolve => setTimeout(resolve, 1000 + TICK_MS * 3))
    stop()

    assert.ok(gains.length >= 1, 'жодного нарахування за секунду з гаком')
    assert.ok(gains.every(amount => amount > 0), 'нульові нарахування не показуємо')
    // За секунду з гаком пекарня дає небагато — головне, що не по цифрі на тік.
    assert.ok(gains.length <= 3, 'забагато нарахувань: ' + gains.join(', '))
  })

  it('зупинка справді зупиняє', async function () {
    this.timeout(5000)
    const game = bakeryGame()
    let ticks = 0

    const stop = startPassiveIncome(game, () => { ticks++ })
    await new Promise(resolve => setTimeout(resolve, TICK_MS * 3))
    stop()
    const afterStop = ticks

    await new Promise(resolve => setTimeout(resolve, TICK_MS * 3))
    assert.strictEqual(ticks, afterStop)
  })
})
