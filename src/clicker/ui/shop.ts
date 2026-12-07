/* Побудова карток магазину: покращення та бусти.
   Постійні бонуси тепер живуть у древі навичок — див. skillTree.ts.
   Тут лише створення й розкладання по колонках — тексти оновлює render.ts */

import { ponyBoostCatalog } from '../data/boosts.js'
import { ponyUpgradeCatalog } from '../data/upgrades.js'
import type { PonyClicker } from '../game/PonyClicker.js'
import type { Boost, BoostGroup, UpgradeKind } from '../types.js'
import { createCard, type Card } from '../../shared/card.js'
import { el } from '../../shared/dom.js'
import { formatDuration, formatPercent, formatTime } from '../../shared/format.js'
import type { ConfirmDialog } from './modal.js'

export interface ShopCards {
  upgrades: Record<string, Card>
  boosts: Record<string, Card>
}

export function buildShop(game: PonyClicker, dialog: ConfirmDialog, afterBuy: () => void): ShopCards {
  const upgrades = buildUpgradeCards(game, afterBuy)
  const boosts = buildBoostCards(game, dialog, afterBuy)
  return { upgrades, boosts }
}

function buildUpgradeCards(game: PonyClicker, afterBuy: () => void): Record<string, Card> {
  const lists: Record<UpgradeKind, HTMLElement> = {
    hoof: el('hoofShopList'),
    bakery: el('bakeryShopList'),
  }

  const cards: Record<string, Card> = {}
  ponyUpgradeCatalog.forEach(upgrade => {
    const card = createCard(
      upgrade.currency === 'sparks' ? 'sparks' : '',
      upgrade.desc,
      () => { game.buyUpgrade(upgrade.id); afterBuy() },
    )
    lists[upgrade.kind].appendChild(card.root)
    cards[upgrade.id] = card
  })
  return cards
}

function buildBoostCards(game: PonyClicker, dialog: ConfirmDialog, afterBuy: () => void): Record<string, Card> {
  const lists: Record<BoostGroup, HTMLElement> = {
    bits: el('bitsBoostList'),
    sparks: el('sparksBoostList'),
    blast: el('blastBoostList'),
  }

  const cards: Record<string, Card> = {}
  ponyBoostCatalog.forEach(boost => {
    const card = createCard(
      boostCardClass(boost.group),
      boostDescription(boost),
      () => { tryBuyBoost(game, dialog, boost); afterBuy() },
    )
    lists[boost.group].appendChild(card.root)
    cards[boost.id] = card
  })
  return cards
}

const boostCardClass = (group: BoostGroup): string =>
  group === 'blast' ? 'blast' : group === 'sparks' ? 'sparks' : 'boost'

function boostDescription(boost: Boost): string {
  let desc = formatPercent(boost.bonus) + ' до всіх бітсів на ' + formatDuration(boost.durationSec) + '.'
  if (boost.group === 'blast') desc += ' Інші бусти не купити, поки діє.'
  return desc
}

/** Слабший буст замість сильнішого — спершу перепитуємо. */
function tryBuyBoost(game: PonyClicker, dialog: ConfirmDialog, boost: Boost): void {
  const warning = game.downgradeWarning(boost)
  if (!warning) {
    game.buyBoost(boost.id)
    return
  }
  dialog.ask(
    'Зараз діє «' + warning.current.name + '» (' + formatPercent(warning.current.bonus) + '), ще ' + formatTime(warning.secondsLeft) +
    '. Буст «' + boost.name + '» (' + formatPercent(boost.bonus) + ') скасує його, а приріст буде меншим — це погіршення. Купити все одно?',
    'Так, купити',
    () => game.buyBoost(boost.id),
  )
}
