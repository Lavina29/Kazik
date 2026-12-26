import assert from 'node:assert'
import { PonyClicker } from '../src/clicker/game/PonyClicker.js'
import { Pull } from '../src/gacha/core.js'
import {
  NEWBIE_PULL_COST_SPARKS,
  PULL_COST_SPARKS,
  ULT_COOLDOWN_SEC,
  ULT_POWER_MULTIPLIER,
} from '../src/clicker/config.js'
import { materialCatalog, materialFor } from '../src/materials/catalog.js'
import { COMMON_MATERIAL_AMOUNT, RARE_MATERIAL_AMOUNT, rollMaterial } from '../src/materials/drop.js'
import { skillNodes } from '../src/ponies/catalog.js'
import { Pony } from '../src/ponies/pony.js'
import { nodeCost, permanentBonuses } from '../src/ponies/power.js'
import { classBranches, harmonyBranch, personalBranch } from '../src/ponies/trees.js'
import { STARTER_PONY_ID } from '../src/ponies/roster.js'

/** Гра з грошима, матеріалами й без випадковості: random() === 1 — ні критів, ні щасливих Іскор. */
function richGame(character?: string): PonyClicker {
  const game = new PonyClicker({ random: () => 1 })
  game.bitsPurse = 10_000_000
  game.sparksOfFriendship = 1000
  for (const material of materialCatalog) game.materials[material.id] = 500
  if (character) game.setCharacter(character)
  return game
}

describe('древо навичок', () => {
  describe('дані', () => {
    it('id вузлів не повторюються', () => {
      const ids = skillNodes.map(node => node.id)
      assert.strictEqual(new Set(ids).size, ids.length)
    })

    it('кожна вимога вказує на наявний вузол', () => {
      const ids = new Set(skillNodes.map(node => node.id))
      for (const node of skillNodes) {
        for (const required of node.requires) {
          assert.ok(ids.has(required), node.id + ' вимагає невідомий вузол ' + required)
        }
      }
    })

    it('персональна гілка — це ульта, а далі пасивки', () => {
      const fallenstar = Pony.findById('fallenstar')!
      const branch = personalBranch(fallenstar)

      assert.strictEqual(branch.nodes[0].id, fallenstar.skills.ultimate.id)
      assert.strictEqual(branch.nodes[0].ultimate?.name, 'Зоряний шторм')
      assert.deepStrictEqual(branch.nodes[1].requires, [fallenstar.skills.ultimate.id])
      assert.strictEqual(branch.nodes.length, 1 + fallenstar.skills.passives.length)
    })

    it('кожен наступний рівень дорожчає', () => {
      const node = classBranches.earth.nodes[0] // «Міцне коріння», 5 рівнів
      assert.ok(node.maxLevel > 1)
      assert.ok(nodeCost(node, 1) > nodeCost(node, 0))
    })
  })

  describe('де що діє', () => {
    it('«Гармонія» діє навіть без поні', () => {
      const levels = { 'harmony.honesty': 1 }
      assert.strictEqual(permanentBonuses(levels, null).allPercent, 0.005)
      assert.strictEqual(harmonyBranch.nodes[0].id, 'harmony.honesty')
    })

    it('класова гілка мовчить за поні іншого класу', () => {
      const game = richGame('honey') // земна
      game.buySkill('earth.roots')   // +5 бітсів щосекунди

      assert.strictEqual(game.baseBitsPerSecond, 5)
      game.setCharacter('ribbon')    // пегас
      assert.strictEqual(game.baseBitsPerSecond, 0)
      assert.strictEqual(game.skillLevel('earth.roots'), 1) // куплене не зникло
    })

    it('персональні пасивки діють лише за свою поні', () => {
      const game = richGame('fallenstar')
      game.buySkill('fallenstar.ult')
      game.buySkill('fallenstar.aura') // +6% до всіх бітсів

      assert.strictEqual(game.harmonyBonus, 0.06)
      game.setCharacter('candy')
      assert.strictEqual(game.harmonyBonus, 0)
    })

    it('бонуси ульти не працюють, поки її не ввімкнено', () => {
      const game = richGame('fallenstar')
      game.buySkill('fallenstar.ult') // ульта дає +150%, але лише під час дії
      assert.strictEqual(game.harmonyBonus, 0)
      assert.strictEqual(game.bitsPerHoofRaw(), 1)
    })
  })

  describe('купівля вузлів', () => {
    it('закритий вузол не купується, поки не відкритий попередній', () => {
      const game = richGame('fallenstar')
      assert.strictEqual(game.buySkill('fallenstar.aura'), false)
      assert.strictEqual(game.skillLevel('fallenstar.aura'), 0)
    })

    it('платимо тією валютою, що вказана у вузлі', () => {
      const game = richGame('ribbon')
      const bitsBefore = game.bitsPurse
      const sparksBefore = game.sparksOfFriendship

      game.buySkill('pegasus.wingbeat') // 400 🪙
      assert.strictEqual(game.bitsPurse, bitsBefore - 400)
      assert.strictEqual(game.sparksOfFriendship, sparksBefore)

      game.buySkill('pegasus.speed')
      game.buySkill('pegasus.sonic')    // 10 ✨
      assert.strictEqual(game.sparksOfFriendship, sparksBefore - 10)
    })

    it('ульта й пасивки коштують «свій» матеріал поні', () => {
      const game = richGame('ribbon') // пегас 5★
      const own = materialFor('pegasus', 5)
      const other = materialFor('pegasus', 4)
      const ownBefore = game.materialBalance(own.id)
      const otherBefore = game.materialBalance(other.id)
      const sparksBefore = game.sparksOfFriendship

      const ult = game.findSkill('ribbon.ult')!
      assert.strictEqual(ult.cost.currency, 'material')
      assert.strictEqual(ult.cost.materialId, own.id)

      game.buySkill('ribbon.ult')
      assert.strictEqual(game.materialBalance(own.id), ownBefore - ult.cost.amount)
      assert.strictEqual(game.materialBalance(other.id), otherBefore) // чужий не чіпаємо
      assert.strictEqual(game.sparksOfFriendship, sparksBefore)       // Іскри теж
    })

    it('без матеріалу ульту не відкрити, навіть із повним гаманцем', () => {
      const game = richGame('fallenstar')
      game.materials[materialFor('unicorn', 5).id] = 0

      assert.strictEqual(game.buySkill('fallenstar.ult'), false)
      assert.strictEqual(game.skillLevel('fallenstar.ult'), 0)
    })

    it('більше за maxLevel не продається', () => {
      const game = richGame('honey')
      const node = game.findSkill('earth.roots')!
      for (let i = 0; i < node.maxLevel + 3; i++) game.buySkill(node.id)

      assert.strictEqual(game.skillLevel(node.id), node.maxLevel)
      assert.strictEqual(game.canBuySkill(node), false)
    })

    it('рівні складаються: 5 рівнів «Міцного коріння» — +25 щосекунди', () => {
      const game = richGame('honey')
      for (let i = 0; i < 5; i++) game.buySkill('earth.roots')
      assert.strictEqual(game.baseBitsPerSecond, 25)
    })
  })

  describe('ульта', () => {
    it('без купленого вузла кнопка не працює', () => {
      const game = richGame('fallenstar')
      game.ultEnergy = 100
      assert.strictEqual(game.canCastUlt(), false)
      assert.strictEqual(game.castUlt(), false)
    })

    it('енергія копиться за кліки', () => {
      const game = richGame('fallenstar')
      game.buySkill('fallenstar.ult')
      game.clickHoof()
      game.clickHoof()
      assert.strictEqual(game.ultEnergy, 2)
      assert.strictEqual(game.canCastUlt(), false) // треба 60
    })

    it('увімкнена ульта додає бонуси й сама гасне', () => {
      const game = richGame('fallenstar')
      game.buySkill('fallenstar.ult')
      game.ultEnergy = game.ultEnergyMax

      const at = 1_000_000
      assert.ok(game.castUlt(at))
      assert.strictEqual(game.ultEnergy, 0)
      assert.strictEqual(game.getActiveUlt(at)?.name, 'Зоряний шторм')
      assert.strictEqual(game.bitsPerHoofRaw(at), 4) // 1 * (1 + 150% * ×2)

      const after = at + 21_000 // ульта триває 20 с.
      assert.strictEqual(game.getActiveUlt(after), null)
      assert.strictEqual(game.bitsPerHoofRaw(after), 1)
    })

    it('після ульти йде перепочинок — повна шкала не допомагає', () => {
      const game = richGame('fallenstar')
      game.buySkill('fallenstar.ult')
      game.ultEnergy = game.ultEnergyMax

      const at = 1_000_000
      assert.ok(game.castUlt(at))
      const ended = at + 20_000 // ульта триває 20 с
      game.ultEnergy = game.ultEnergyMax

      assert.strictEqual(game.getActiveUlt(ended), null)
      assert.strictEqual(game.canCastUlt(ended), false)
      assert.strictEqual(game.ultCooldownLeft(ended), ULT_COOLDOWN_SEC)
      assert.strictEqual(game.castUlt(ended), false)

      const ready = ended + ULT_COOLDOWN_SEC * 1000
      assert.strictEqual(game.ultCooldownLeft(ready), 0)
      assert.strictEqual(game.canCastUlt(ready), true)
    })

    it('поки ульта працює, перепочинку ще немає', () => {
      const game = richGame('fallenstar')
      game.buySkill('fallenstar.ult')
      game.ultEnergy = game.ultEnergyMax

      const at = 1_000_000
      game.castUlt(at)
      assert.strictEqual(game.ultCooldownLeft(at + 5_000), 0)
      assert.strictEqual(game.ultSecondsLeft(at + 5_000), 15)
    })

    it('навички єдинорога подовжують і підсилюють ульту', () => {
      const game = richGame('candy')
      game.buySkill('unicorn.spark')
      game.buySkill('unicorn.focus')
      game.buySkill('unicorn.telekinesis')
      game.buySkill('unicorn.arcane')  // +25% до сили ульти
      game.buySkill('candy.ult')
      game.ultEnergy = game.ultEnergyMax

      const at = 2_000_000
      game.castUlt(at)
      // ульта дає +80%, множник ×2 і ще чверть зверху -> +200%
      const expected = game.baseBitsPerHoof * (1 + game.harmonyBonus + 0.8 * ULT_POWER_MULTIPLIER * 1.25)
      assert.ok(Math.abs(game.bitsPerHoofRaw(at) - expected) < 1e-9,
        'очікували ' + expected + ', отримали ' + game.bitsPerHoofRaw(at))
    })
  })

  describe('класові дрібниці', () => {
    it('крит множить клік пегаса', () => {
      const always = new PonyClicker({ random: () => 0 }) // завжди крит
      always.bitsPurse = 10_000_000
      always.sparksOfFriendship = 1000
      always.setCharacter('ribbon')
      always.buySkill('pegasus.wingbeat') // +3 за клік
      always.buySkill('pegasus.speed')    // +6% за клік
      always.buySkill('pegasus.sonic')    // 10% шансу криту

      const result = always.clickHoof()
      assert.strictEqual(result.crit, true)
      assert.strictEqual(result.gained, Math.floor(4 * 1.06 * 2))
    })

    it('земна поні розтягує бусти', () => {
      const game = richGame('honey')
      game.buySkill('earth.roots')
      game.buySkill('earth.harvest')
      game.buySkill('earth.feast') // +20% до тривалості бустів

      const cider = game.findBoost('appleCider')!
      assert.strictEqual(game.boostDurationSec(cider), 72) // 60 с. + 20%
    })

    it('єдиноріг іноді дістає зайву Іскру', () => {
      const game = new PonyClicker({ random: () => 0 }) // завжди щастить
      game.bitsPurse = 10_000_000
      game.sparksOfFriendship = 1000
      game.setCharacter('candy')
      game.buySkill('unicorn.spark')
      game.buySkill('unicorn.focus')
      game.buySkill('unicorn.starlight') // шанс на додаткову Іскру

      game.sparksOfFriendship = 0
      game.earnBits(1000) // рівно на одну Іскру
      assert.strictEqual(game.sparksOfFriendship, 2)
      assert.strictEqual(game.sparksEverGranted, 1)
    })
  })

  describe('матеріали з банера', () => {
    /** Перший виклик віддає задане число (кидок на рідкість), далі — завжди min. */
    const rollWith = (first: number) => {
      let used = false
      return (min: number): number => {
        if (used) return min
        used = true
        return first
      }
    }

    it('крутка без поні дає матеріал', () => {
      const common = rollMaterial(rollWith(100)) // 100 — більше за шанс рідкісного
      assert.strictEqual(common.material.rarity, 4)
      assert.strictEqual(common.amount, COMMON_MATERIAL_AMOUNT)

      const rare = rollMaterial(rollWith(1))
      assert.strictEqual(rare.material.rarity, 5)
      assert.strictEqual(rare.amount, RARE_MATERIAL_AMOUNT)
    })

    it('матеріал лягає в гаманець і додається до наявного', () => {
      const game = new PonyClicker()
      game.addMaterial('starDust', 6)
      game.addMaterial('starDust', 4)
      assert.strictEqual(game.materialBalance('starDust'), 10)
    })

    it('крутка коштує Іскри', () => {
      const game = new PonyClicker()
      game.notePonyPulled() // не новачок: повна ціна
      game.sparksOfFriendship = PULL_COST_SPARKS * 2

      assert.strictEqual(game.canPull(), true)
      assert.strictEqual(game.payForPull(), true)
      assert.strictEqual(game.sparksOfFriendship, PULL_COST_SPARKS)

      game.payForPull()
      assert.strictEqual(game.canPull(), false)
      assert.strictEqual(game.payForPull(), false)
      assert.strictEqual(game.sparksOfFriendship, 0)
    })
  })

  describe('стартова поні', () => {
    it('нова гра починається з подарованої поні, а не «без класу»', () => {
      const game = new PonyClicker()
      assert.strictEqual(game.characterId, STARTER_PONY_ID)
      assert.strictEqual(game.pony?.id, STARTER_PONY_ID)
      assert.ok(game.ultimate, 'у стартової поні є ульта')
    })

    it('подарунок не з\'їдає знижку новачка', () => {
      const game = new PonyClicker()
      assert.strictEqual(game.hasNewbieDiscount, true, 'нікого ще не вибито — знижка на місці')
      assert.strictEqual(game.pullCost, NEWBIE_PULL_COST_SPARKS)
    })

    it('порожнє збереження теж дає стартову поні', () => {
      const game = new PonyClicker()
      game.loadState({})
      assert.strictEqual(game.characterId, STARTER_PONY_ID)
    })
  })

  describe('знижка новачка', () => {
    it('поки поні не вибито, крутка коштує дешевше', () => {
      const game = new PonyClicker()

      assert.strictEqual(game.hasNewbieDiscount, true)
      assert.strictEqual(game.pullCost, NEWBIE_PULL_COST_SPARKS)
      assert.ok(NEWBIE_PULL_COST_SPARKS < PULL_COST_SPARKS)

      game.sparksOfFriendship = NEWBIE_PULL_COST_SPARKS
      assert.strictEqual(game.canPull(), true)
      assert.strictEqual(game.payForPull(), true)
      assert.strictEqual(game.sparksOfFriendship, 0)
    })

    it('перша вибита поні закриває знижку', () => {
      const game = new PonyClicker()
      game.sparksOfFriendship = PULL_COST_SPARKS

      assert.strictEqual(game.notePonyPulled(), true)
      assert.strictEqual(game.hasNewbieDiscount, false)
      assert.strictEqual(game.pullCost, PULL_COST_SPARKS)
      // вдруге прапорець не чіпаємо
      assert.strictEqual(game.notePonyPulled(), false)
    })

    it('зі знижкою шлях до гаранту 4★ помітно дешевший', () => {
      // hard_pity_4 рахує невдалі крутки, тож гарантована поні — на наступній.
      const guaranteedPulls = new Pull().hard_pity_4 + 1
      const withDiscount = NEWBIE_PULL_COST_SPARKS * guaranteedPulls
      const fullPrice = PULL_COST_SPARKS * guaranteedPulls

      assert.ok(withDiscount < fullPrice,
        `${guaranteedPulls} круток зі знижкою (${withDiscount}) мають бути дешевші за повну ціну (${fullPrice})`)
    })

    it('прапорець переживає перезавантаження', () => {
      const game = new PonyClicker()
      game.notePonyPulled()

      const copy = new PonyClicker()
      copy.loadState(game.serialize())
      assert.strictEqual(copy.hasNewbieDiscount, false)

      const fresh = new PonyClicker()
      fresh.loadState(null)
      assert.strictEqual(fresh.hasNewbieDiscount, true)
    })
  })

  describe('збереження', () => {
    it('рівні вузлів і ульта переживають перезавантаження', () => {
      const game = richGame('fallenstar')
      game.buySkill('fallenstar.ult')
      game.ultEnergy = 10

      const copy = new PonyClicker()
      copy.loadState(game.serialize())
      assert.strictEqual(copy.skillLevel('fallenstar.ult'), 1)
      assert.strictEqual(copy.ultEnergy, 10)
      assert.strictEqual(copy.characterId, 'fallenstar')
    })

    it('перепочинок ульти не збивається перезавантаженням', () => {
      const game = richGame('fallenstar')
      game.buySkill('fallenstar.ult')
      game.ultEnergy = game.ultEnergyMax
      const at = 1_000_000
      game.castUlt(at)

      const copy = new PonyClicker()
      copy.loadState(game.serialize())
      assert.strictEqual(copy.ultReadyAt, game.ultReadyAt)
      assert.strictEqual(copy.canCastUlt(copy.ultReadyAt - 1), false)
    })

    it('у старому збереженні перепочинку немає — ульта готова', () => {
      const game = richGame('fallenstar')
      game.buySkill('fallenstar.ult')
      const old = game.serialize()
      delete (old as Partial<typeof old>).ultReadyAt

      const copy = new PonyClicker()
      copy.loadState(old)
      copy.ultEnergy = copy.ultEnergyMax
      assert.strictEqual(copy.ultReadyAt, 0)
      assert.strictEqual(copy.canCastUlt(), true)
    })

    it('лічильники гаранта переживають перезавантаження', () => {
      const game = new PonyClicker()
      game.setPity({ pulls: 73, pulls_4: 4, chance: 6.4, garant: true, garant_4: false })

      const copy = new PonyClicker()
      copy.loadState(JSON.parse(JSON.stringify(game.serialize())))
      assert.deepStrictEqual(copy.pity, { pulls: 73, pulls_4: 4, chance: 6.4, garant: true, garant_4: false })

      const baner = Pull.restore(copy.pity)
      assert.strictEqual(baner.pulls, 73)
      assert.strictEqual(baner.garant, true)
    })

    it('матеріали переживають перезавантаження, чужі id відкидаються', () => {
      const game = new PonyClicker()
      game.loadState({ materials: { starDust: 7, 'нема.такого': 5, cloudFeather: -3 } })

      assert.strictEqual(game.materialBalance('starDust'), 7)
      assert.strictEqual(game.materialBalance('нема.такого'), 0)
      assert.strictEqual(game.materialBalance('cloudFeather'), 0)
    })

    it('старі Елементи Гармонії стають вузлами стовбура', () => {
      const game = new PonyClicker()
      game.loadState({ upgradesOwned: { elementHonesty: 1, elementMagic: 1 } })

      assert.strictEqual(game.skillLevel('harmony.honesty'), 1)
      assert.strictEqual(game.skillLevel('harmony.magic'), 1)
      assert.strictEqual(game.harmonyBonus, 0.02) // 0,5% + 1,5%
    })

    it('невідомі вузли зі збереження ігноруються', () => {
      const game = new PonyClicker()
      game.loadState({ skillLevels: { 'нема.такого': 5, 'earth.roots': 99 } })

      assert.strictEqual(game.skillLevel('нема.такого'), 0)
      assert.strictEqual(game.skillLevel('earth.roots'), 5) // не більше maxLevel
    })
  })
})
