/* Перемальовування екрана: єдине місце, де стан гри перетворюється на тексти.
   Нічого не вирішує — тільки показує те, що каже PonyClicker. */

import { UNLOCK_PREVIOUS_COUNT } from '../config.js'
import { ponyBoostCatalog } from '../data/boosts.js'
import { ponyUpgradeCatalog } from '../data/upgrades.js'
import type { Pony } from '../../ponies/pony.js'
import { activeBranches } from '../../ponies/power.js'
import { classBranches, type SkillNode } from '../../ponies/trees.js'
import type { PonyClicker } from '../game/PonyClicker.js'
import type { Boost, Currency } from '../types.js'
import { el } from '../../shared/dom.js'
import { formatNumber, formatPercent, formatTime } from './format.js'
import type { ShopCards } from './shop.js'
import type { SkillCards } from './skillTree.js'

const currencyIcon = (currency: Currency): string => (currency === 'sparks' ? '✨' : '🪙')

export function createRenderer(game: PonyClicker, cards: ShopCards, skills: SkillCards): () => void {
  const labels = {
    bits: el('bitsPurseLabel'),
    sparks: el('sparksLabel'),
    perHoof: el('perHoofLabel'),
    perSecond: el('perSecondLabel'),
    harmony: el('harmonyLabel'),
    boostBonus: el('boostBonusLabel'),
    crit: el('critLabel'),
    sparkProgress: el('sparkProgress'),
    sparkHint: el('sparkHint'),
    activeBoosts: el('activeBoosts'),
    character: el('characterName'),
    characterKind: el('characterKind'),
    ultBar: el('ultEnergyBar'),
    ultButton: el<HTMLButtonElement>('ultButton'),
    ultHint: el('ultHint'),
    skillPony: el('skillPonyName'),
    skillKind: el('skillPonyKind'),
    skillHint: el('skillPonyHint'),
    personalTitle: el('personalBranchTitle'),
    personalHint: el('personalBranchHint'),
  }

  const nodeName = new Map(skills.all.map(node => [node.id, node.name]))
  const personalIds = new Set(Object.values(skills.personalNodes).flat().map(node => node.id))

  function renderCharacter(): void {
    const pony = game.pony
    labels.character.textContent = pony ? pony.icon + ' ' + pony.name : game.characterName
    labels.characterKind.textContent = pony ? pony.kindName : 'без класу'
  }

  function renderWallet(now: number): void {
    labels.bits.textContent = formatNumber(game.bitsPurse)
    labels.sparks.textContent = formatNumber(game.sparksOfFriendship)
    labels.perHoof.textContent = formatNumber(Math.round(game.bitsPerHoofRaw(now)))
    labels.perSecond.textContent = formatNumber(Math.floor(game.bitsPerSecondRaw(now)))
    labels.harmony.textContent = formatPercent(game.harmonyBonus)
    labels.boostBonus.textContent = formatPercent(game.boostBonus(now))
    labels.crit.textContent = formatPercent(game.powerAt(now).critChance)

    const sparkInfo = game.sparkInfo
    labels.sparkProgress.style.width = (sparkInfo.remaining / sparkInfo.costEach * 100) + '%'
    labels.sparkHint.textContent =
      'До наступної Іскри ✨: ще ' + formatNumber(sparkInfo.costEach - sparkInfo.remaining) +
      ' бітсів (кожна Іскра зараз коштує ' + formatNumber(sparkInfo.costEach) + ')'
  }

  function renderUpgrades(): void {
    ponyUpgradeCatalog.forEach(upgrade => {
      const card = cards.upgrades[upgrade.id]
      const visible = game.isUpgradeVisible(upgrade)
      card.root.hidden = !visible
      if (!visible) return

      const owned = game.upgradesOwned[upgrade.id]
      card.title.textContent = upgrade.name + (upgrade.maxOwned === 1 ? '' : ' (×' + owned + ')')

      if (game.isMaxed(upgrade)) {
        card.button.textContent = 'Куплено ✓'
      } else if (!game.isUpgradeUnlocked(upgrade)) {
        const previous = game.findUpgrade(upgrade.previousId)
        card.button.textContent = previous
          ? 'Потрібно ' + UNLOCK_PREVIOUS_COUNT + '× ' + previous.name +
            ' (' + game.upgradesOwned[previous.id] + '/' + UNLOCK_PREVIOUS_COUNT + ')'
          : 'Поки недоступно'
      } else {
        card.button.textContent = 'Купити: ' + formatNumber(game.upgradeCost(upgrade)) + ' ' + currencyIcon(upgrade.currency)
      }
      card.button.disabled = !game.canAffordUpgrade(upgrade)
    })
  }

  function renderBoosts(now: number): void {
    ponyBoostCatalog.forEach(boost => {
      const card = cards.boosts[boost.id]
      card.title.textContent = boost.name

      const reason = game.boostBlockReason(boost, now)
      if (reason === 'active') card.button.textContent = 'Діє ще ' + formatTime(game.boostSecondsLeft(now))
      else if (reason === 'blast') card.button.textContent = 'Діє вибуховий пиріг'
      else card.button.textContent = 'Купити: ' + formatNumber(game.boostPrice(boost)) + ' ' + currencyIcon(boost.currency)

      card.button.disabled = !game.canBuyBoost(boost)
    })

    renderChips(game.getActiveBoost(now), now)
  }

  function renderChips(activeBoost: Boost | null, now: number): void {
    labels.activeBoosts.replaceChildren()

    if (activeBoost) {
      const chip = document.createElement('span')
      chip.className = 'boost-chip' + (activeBoost.group === 'blast' ? ' blast' : '')
      chip.textContent = activeBoost.name + ' · ' + formatPercent(activeBoost.bonus) + ' · ' + formatTime(game.boostSecondsLeft(now))
      labels.activeBoosts.appendChild(chip)
    }

    const ult = game.getActiveUlt(now)
    if (ult) {
      const chip = document.createElement('span')
      chip.className = 'boost-chip ult'
      chip.textContent = 'Ульта: ' + ult.name + ' · ' + formatTime(game.ultSecondsLeft(now))
      labels.activeBoosts.appendChild(chip)
    }
  }

  /* --- Древо навичок --- */

  function renderSkillHeader(pony: Pony | null): void {
    labels.skillPony.textContent = pony ? pony.icon + ' ' + pony.name : game.characterName
    labels.skillKind.textContent = pony ? pony.kindName : 'без класу'
    labels.skillHint.textContent = pony
      ? 'Зараз працюють: «Гармонія», гілка «' + classBranches[pony.kind].title + '» і власні навички поні ' + pony.name + '.'
      : 'У Поняшки немає класу — працює лише «Гармонія». Обери поні з банера, щоб увімкнути клас і ульту.'

    labels.personalTitle.textContent = pony ? 'Навички: ' + pony.name : 'Навички поні'
    labels.personalHint.textContent = pony
      ? 'Спершу ульта, далі пасивки. Діють, поки обрана ця поні.'
      : 'Обери поні, щоб відкрити її ульту й пасивки.'
  }

  function renderSkills(): void {
    const pony = game.pony
    renderSkillHeader(pony)

    const activeIds = new Set(activeBranches(pony).flatMap(branch => branch.nodes.map(node => node.id)))
    const mineIds = new Set((skills.personalNodes[game.characterName] ?? []).map(node => node.id))

    for (const node of skills.all) {
      const card = skills.nodes[node.id]
      // З персональних гілок показуємо лише гілку обраної поні.
      card.root.hidden = personalIds.has(node.id) && !mineIds.has(node.id)
      if (card.root.hidden) continue

      const level = game.skillLevel(node.id)
      card.title.textContent = node.maxLevel > 1
        ? node.name + ' (ур. ' + level + '/' + node.maxLevel + ')'
        : node.name
      card.button.textContent = skillButtonText(node, level)
      card.button.disabled = !game.canBuySkill(node)
      // Куплений вузол, що зараз мовчить (інший клас або інша поні).
      card.root.classList.toggle('is-idle', level > 0 && !activeIds.has(node.id))
      card.root.classList.toggle('is-owned', level > 0 && activeIds.has(node.id))
    }
  }

  function skillButtonText(node: SkillNode, level: number): string {
    if (game.isSkillMaxed(node)) return node.maxLevel > 1 ? 'Максимум ✓' : 'Відкрито ✓'
    if (!game.isSkillUnlocked(node)) {
      const missing = node.requires.filter(id => game.skillLevel(id) === 0).map(id => nodeName.get(id) ?? id)
      return 'Спершу: ' + missing.join(' + ')
    }
    const price = formatNumber(game.skillCost(node)) + ' ' + currencyIcon(node.cost.currency)
    return (level > 0 ? 'Прокачати: ' : 'Відкрити: ') + price
  }

  function renderUlt(now: number): void {
    const ult = game.ultimate
    const active = game.getActiveUlt(now)
    const energyMax = game.ultEnergyMax

    labels.ultBar.style.width = Math.min(100, game.ultEnergy / energyMax * 100) + '%'
    labels.ultButton.disabled = !game.canCastUlt(now)

    if (!ult) {
      labels.ultButton.textContent = 'Ульта'
      labels.ultHint.textContent = 'Обери поні — ульта з її древа навичок'
      return
    }
    labels.ultButton.textContent = 'Ульта: ' + ult.name

    if (active) {
      labels.ultHint.textContent = 'Діє ще ' + formatTime(game.ultSecondsLeft(now))
    } else if (!game.isUltimateUnlocked) {
      labels.ultHint.textContent = 'Відкрий «' + ult.name + '» у древі навичок'
    } else {
      labels.ultHint.textContent = 'Енергія: ' + Math.floor(game.ultEnergy) + '/' + energyMax +
        (game.ultEnergy >= energyMax ? ' — готово!' : ' (копиться за кліки)')
    }
  }

  return function render(): void {
    const now = Date.now()
    renderCharacter()
    renderWallet(now)
    renderUpgrades()
    renderBoosts(now)
    renderSkills()
    renderUlt(now)
  }
}
