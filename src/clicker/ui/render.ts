/* Перемальовування екрана: єдине місце, де стан гри перетворюється на тексти.
   Нічого не вирішує — тільки показує те, що каже PonyClicker. */

import { ULT_COOLDOWN_SEC, UNLOCK_PREVIOUS_COUNT } from '../config.js'
import { ponyBoostCatalog } from '../data/boosts.js'
import { ponyUpgradeCatalog } from '../data/upgrades.js'
import type { PonyClicker } from '../game/PonyClicker.js'
import type { Boost } from '../types.js'
import { ponyArtUrl, ponyHeadUrl } from '../../ponies/art.js'
import { ponyNameOf } from '../../ponies/pony.js'
import { el } from '../../shared/dom.js'
import { formatNumber, formatPercent, formatTime } from '../../shared/format.js'
import { currencyWord, setPriceLabel } from '../../shared/ui/currency.js'
import type { ShopCards } from './shop.js'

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
    face: el<HTMLImageElement>('clickFace'),
    ultBar: el('ultEnergyBar'),
    ultButton: el<HTMLButtonElement>('ultButton'),
    ultHint: el('ultHint'),
  }

  /**
   * Портрет на кнопці-клікері. Спершу пробуємо аватарку (голова з
   * public/img/ponies/head/), не вийшло — повний арт, не вийшло й це —
   * лишається сам кружечок. Так новій поні досить одного файла, а
   * гарну аватарку можна докласти пізніше.
   */
  labels.face.addEventListener('error', () => {
    const stage = labels.face.dataset.stage
    if (stage === 'head' && labels.face.dataset.full) {
      labels.face.dataset.stage = 'full'
      labels.face.src = labels.face.dataset.full
      return
    }
    labels.face.dataset.stage = 'none'
    labels.face.hidden = true
    // Порожній кружечок сам про себе не розкаже, тому кажемо в консоль.
    console.warn('Не знайшлося ні аватарки, ні арта поні «' + labels.face.dataset.pony + '»: ' +
      ponyHeadUrl(labels.face.dataset.pony ?? '') + ' і ' + (labels.face.dataset.full ?? '—') + '. ' +
      'Якщо файли на місці, сторінка стара: перезберіть (npm run web) і оновіть з Ctrl+F5.')
  })

  function renderFace(ponyId: string | null): void {
    if (!ponyId) {
      labels.face.hidden = true
      return
    }
    if (labels.face.dataset.pony === ponyId) return

    labels.face.dataset.pony = ponyId
    labels.face.dataset.full = ponyArtUrl(ponyId)
    labels.face.dataset.stage = 'head'
    labels.face.hidden = false
    labels.face.src = ponyHeadUrl(ponyId)
  }

  function renderCharacter(): void {
    const pony = game.pony
    labels.character.textContent = pony ? pony.name : ponyNameOf(game.characterId)
    labels.characterKind.textContent = pony ? pony.kindName : 'без класу'
    labels.face.alt = pony ? pony.name : ''
    renderFace(pony ? pony.id : null)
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
      'До наступної Іскри: ще ' + formatNumber(sparkInfo.costEach - sparkInfo.remaining) +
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
        card.button.textContent = 'Куплено'
      } else if (!game.isUpgradeUnlocked(upgrade)) {
        const previous = game.findUpgrade(upgrade.previousId)
        card.button.textContent = previous
          ? 'Потрібно ' + UNLOCK_PREVIOUS_COUNT + '× ' + previous.name +
            ' (' + game.upgradesOwned[previous.id] + '/' + UNLOCK_PREVIOUS_COUNT + ')'
          : 'Поки недоступно'
      } else if (poor) {
        // Сіра кнопка має казати, чого саме бракує, а не просто мовчати.
        setPriceLabel(card.button, 'Бракує ' + formatNumber(short), upgrade.currency)
      } else {
        setPriceLabel(card.button, 'Купити: ' + formatNumber(cost), upgrade.currency)
      }
      card.button.title = poor
        ? 'Ціна: ' + formatNumber(cost) + ' ' + currencyWord(upgrade.currency) +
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
      else if (poor) setPriceLabel(card.button, 'Бракує ' + formatNumber(short), boost.currency)
      else setPriceLabel(card.button, 'Купити: ' + formatNumber(price), boost.currency)

      card.button.title = poor
        ? 'Ціна: ' + formatNumber(price) + ' ' + currencyWord(boost.currency) +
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
    const cooldown = game.ultCooldownLeft(now)

    // Шкала показує те, чого саме зараз чекаємо: дії ульти, перепочинку чи енергії.
    const share = active
      ? game.ultSecondsLeft(now) / Math.max(1, game.ultDurationSec(active))
      : cooldown > 0
        ? 1 - cooldown / ULT_COOLDOWN_SEC
        : game.ultEnergy / energyMax
    labels.ultBar.style.width = Math.max(0, Math.min(100, share * 100)) + '%'
    labels.ultBar.classList.toggle('is-active', !!active)
    labels.ultBar.classList.toggle('is-cooldown', !active && cooldown > 0)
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
    } else if (cooldown > 0) {
      labels.ultHint.textContent = 'Перепочинок: ще ' + formatTime(cooldown)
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
