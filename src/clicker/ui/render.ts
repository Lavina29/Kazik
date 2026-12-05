/* Перемальовування екрана: єдине місце, де стан гри перетворюється на тексти.
   Нічого не вирішує — тільки показує те, що каже PonyClicker. */

import { UNLOCK_PREVIOUS_COUNT } from '../config.js'
import { ponyBoostCatalog } from '../data/boosts.js'
import { ponyUpgradeCatalog } from '../data/upgrades.js'
import type { PonyClicker } from '../game/PonyClicker.js'
import type { Boost, Currency } from '../types.js'
import { el } from '../../shared/dom.js'
import { formatNumber, formatPercent, formatTime } from './format.js'
import type { ShopCards } from './shop.js'

const currencyIcon = (currency: Currency): string => (currency === 'sparks' ? '✨' : '🪙')

export function createRenderer(game: PonyClicker, cards: ShopCards): () => void {
  const labels = {
    bits: el('bitsPurseLabel'),
    sparks: el('sparksLabel'),
    perHoof: el('perHoofLabel'),
    perSecond: el('perSecondLabel'),
    harmony: el('harmonyLabel'),
    boostBonus: el('boostBonusLabel'),
    sparkProgress: el('sparkProgress'),
    sparkHint: el('sparkHint'),
    activeBoosts: el('activeBoosts'),
    character: el('characterName'),
  }

  function renderCharacter(): void {
    labels.character.textContent = game.characterName
  }

  function renderWallet(now: number): void {
    labels.bits.textContent = formatNumber(game.bitsPurse)
    labels.sparks.textContent = formatNumber(game.sparksOfFriendship)
    labels.perHoof.textContent = formatNumber(Math.round(game.bitsPerHoofRaw(now)))
    labels.perSecond.textContent = formatNumber(Math.floor(game.bitsPerSecondRaw(now)))
    labels.harmony.textContent = formatPercent(game.harmonyBonus)
    labels.boostBonus.textContent = formatPercent(game.boostBonus(now))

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

    renderActiveBoostChip(game.getActiveBoost(now), now)
  }

  function renderActiveBoostChip(activeBoost: Boost | null, now: number): void {
    labels.activeBoosts.replaceChildren()
    if (!activeBoost) return

    const chip = document.createElement('span')
    chip.className = 'boost-chip' + (activeBoost.group === 'blast' ? ' blast' : '')
    chip.textContent = activeBoost.name + ' · ' + formatPercent(activeBoost.bonus) + ' · ' + formatTime(game.boostSecondsLeft(now))
    labels.activeBoosts.appendChild(chip)
  }

  return function render(): void {
    const now = Date.now()
    renderCharacter()
    renderWallet(now)
    renderUpgrades()
    renderBoosts(now)
  }
}
