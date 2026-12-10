/* Перемальовування екрана: єдине місце, де стан гри перетворюється на тексти.
   Нічого не вирішує — тільки показує те, що каже PonyClicker. */

import { UNLOCK_PREVIOUS_COUNT } from '../config.js'
import { ponyBoostCatalog } from '../data/boosts.js'
import { ponyUpgradeCatalog } from '../data/upgrades.js'
import type { PonyClicker } from '../game/PonyClicker.js'
import type { Boost, Currency } from '../types.js'
import { ponyNameOf } from '../../ponies/pony.js'
import { el } from '../../shared/dom.js'
import { formatNumber, formatPercent, formatTime } from '../../shared/format.js'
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
    crit: el('critLabel'),
    sparkProgress: el('sparkProgress'),
    sparkHint: el('sparkHint'),
    activeBoosts: el('activeBoosts'),
    character: el('characterName'),
    characterKind: el('characterKind'),
    ultBar: el('ultEnergyBar'),
    ultButton: el<HTMLButtonElement>('ultButton'),
    ultHint: el('ultHint'),
  }

  function renderCharacter(): void {
    const pony = game.pony
    labels.character.textContent = pony ? pony.icon + ' ' + pony.name : ponyNameOf(game.characterId)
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

      const cost = game.upgradeCost(upgrade)
      const short = cost - game.walletBalance(upgrade.currency)
      const poor = !game.isMaxed(upgrade) && game.isUpgradeUnlocked(upgrade) && short > 0

      if (game.isMaxed(upgrade)) {
        card.button.textContent = 'Куплено ✓'
      } else if (!game.isUpgradeUnlocked(upgrade)) {
        const previous = game.findUpgrade(upgrade.previousId)
        card.button.textContent = previous
          ? 'Потрібно ' + UNLOCK_PREVIOUS_COUNT + '× ' + previous.name +
            ' (' + game.upgradesOwned[previous.id] + '/' + UNLOCK_PREVIOUS_COUNT + ')'
          : 'Поки недоступно'
      } else if (poor) {
        // Сіра кнопка має казати, чого саме бракує, а не просто мовчати.
        card.button.textContent = 'Бракує ' + formatNumber(short) + ' ' + currencyIcon(upgrade.currency)
      } else {
        card.button.textContent = 'Купити: ' + formatNumber(cost) + ' ' + currencyIcon(upgrade.currency)
      }
      card.button.title = poor
        ? 'Ціна: ' + formatNumber(cost) + ' ' + currencyIcon(upgrade.currency) +
          ', у вас ' + formatNumber(game.walletBalance(upgrade.currency))
        : ''
      card.button.classList.toggle('is-poor', poor)
      card.button.disabled = !game.canAffordUpgrade(upgrade)
    })
  }

  function renderBoosts(now: number): void {
    ponyBoostCatalog.forEach(boost => {
      const card = cards.boosts[boost.id]
      card.title.textContent = boost.name

      const reason = game.boostBlockReason(boost, now)
      const price = game.boostPrice(boost)
      const short = price - game.walletBalance(boost.currency)
      const poor = !reason && short > 0

      if (reason === 'active') card.button.textContent = 'Діє ще ' + formatTime(game.boostSecondsLeft(now))
      else if (reason === 'blast') card.button.textContent = 'Діє вибуховий пиріг'
      else if (poor) card.button.textContent = 'Бракує ' + formatNumber(short) + ' ' + currencyIcon(boost.currency)
      else card.button.textContent = 'Купити: ' + formatNumber(price) + ' ' + currencyIcon(boost.currency)

      card.button.title = poor
        ? 'Ціна: ' + formatNumber(price) + ' ' + currencyIcon(boost.currency) +
          ', у вас ' + formatNumber(game.walletBalance(boost.currency))
        : ''
      card.button.classList.toggle('is-poor', poor)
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
    renderUlt(now)
  }
}
