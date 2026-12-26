/* Показ вікна банера: усе, що пише в DOM. Нічого не вирішує про ґачу.

   Склад банера не вписаний у розмітку руками: хто зараз із підвищеним
   шансом, бере з ростера той самий ознак standart, що й сама ґача
   (src/gacha/drop.ts). Тому картка не може розійтися з тим, що випадає. */

import type { PullOutcome } from '../gacha/drop.js'
import type { Pull } from '../gacha/core.js'
import { formatPull } from '../gacha/report.js'
import { findMaterial, stoneUrl } from '../materials/catalog.js'
import { Pony, type Rarity } from '../ponies/pony.js'
import { formerNames } from '../ponies/legacy.js'
import type { HistoryStats, PullRecord } from '../history/types.js'
import { el, iconImage } from '../shared/dom.js'
import { formatNumber } from '../shared/format.js'
import { currencyIcon } from '../shared/ui/currency.js'

/** «1 крутка», «2 крутки», «5 круток» — щоб рядок читався живою мовою. */
function pullWord(count: number): string {
  const tens = count % 100
  const ones = count % 10
  if (tens >= 11 && tens <= 14) return 'круток'
  if (ones === 1) return 'крутка'
  if (ones >= 2 && ones <= 4) return 'крутки'
  return 'круток'
}

/** Клас за рідкістю — кольори лежать у styles/gacha.css */
const RARITY_CLASS: Record<Rarity, string> = {
  5: 'is-five',
  4: 'is-four',
}

/** Скільки останніх круток показує шухляда. Глибше гортати нема потреби. */
const HISTORY_SHOWN = 60

export interface BanerView {
  /** Показати, що випало за останній крут. */
  showResult(outcome: PullOutcome): void
  /**
   * Те саме для серії: підсумок замість одного рядка.
   * @param asked скільки круток просили — менше означає, що Іскри скінчились
   */
  showSeries(outcomes: readonly PullOutcome[], asked: number): void
  /** Показати лічильники гаранта. */
  showPity(baner: Pull): void
  /** Показати останні крутки в боковій шухляді. */
  showHistory(records: PullRecord[], stats: HistoryStats): void
  /** Показати Іскри, ціну крутки та знижку новачка. */
  showWallet(wallet: WalletInfo): void
}

/** Усе, що треба знати рядку про гаманець над кнопкою. */
export interface WalletInfo {
  sparks: number
  /** скільки коштує крутка просто зараз */
  cost: number
  /** звичайна ціна — показуємо поруч, коли діє знижка */
  fullCost: number
  /** поки не вибито першу поні, крутки дешевші */
  discounted: boolean
  canPull: boolean
  /** скільки круток робить кнопка серії */
  seriesSize: number
  /** ціна всієї серії за теперішньою ціною крутки */
  seriesCost: number
  canPullSeries: boolean
}

export function createBanerView(): BanerView {
  const output = el('output')
  const status = el('status')
  const sparksLabel = el('sparksLabel')
  const costLabel = el('pullCost')
  const seriesCostLabel = el('pull10Cost')
  const affordLine = el('pullAfford')
  const discountHint = el('pullDiscount')
  const pullButton = el<HTMLButtonElement>('pull')
  const seriesButton = el<HTMLButtonElement>('pull10')
  const historyList = el('historyList')
  const historyStats = el('historyStats')

  el('bannerCast').replaceChildren(...buildCast())

  return {
    showResult(outcome) {
      output.className = outcome.kind === 'pony'
        ? 'parchment result ' + RARITY_CLASS[outcome.pony.rarity]
        : 'parchment result is-material'
      // Матеріалу ставимо його камінець — той самий, що літав на орбіті.
      if (outcome.kind === 'material') {
        output.replaceChildren(
          iconImage(stoneUrl(outcome.material), outcome.material.name),
          ' ' + formatPull(outcome),
        )
      } else {
        output.textContent = formatPull(outcome)
      }
    },

    showSeries(outcomes, asked) {
      if (outcomes.length === 1) {
        this.showResult(outcomes[0]!)
        return
      }

      const ponies = outcomes.filter(item => item.kind === 'pony').length
      const best = outcomes.reduce(
        (top, item) => Math.max(top, item.kind === 'pony' ? item.pony.rarity : 3), 3)

      output.className = 'parchment result ' + (RARITY_CLASS[best as Rarity] ?? 'is-material')
      // Серія могла обірватися: знижка новачка згасає на першій поні, і далі дорожче.
      const short = outcomes.length < asked ? ' · Іскор вистачило лише на стільки' : ''
      output.textContent = outcomes.length + ' круток: ' +
        (ponies ? ponies + ' поні, ' : '') + 'найкраще — ' + best + '★' + short
    },

    showPity(baner) {
      const parts = [
        `Круток без 5★: ${baner.pulls}/${baner.hard_pity_5}`,
        `без 4★: ${baner.pulls_4}/${baner.hard_pity_4}`,
      ]
      if (baner.garant) parts.push('гарант банерної 5★')
      if (baner.garant_4) parts.push('гарант банерної 4★')
      status.textContent = parts.join(' · ')
    },

    showWallet({ sparks, cost, fullCost, discounted, canPull, seriesSize, seriesCost, canPullSeries }) {
      sparksLabel.textContent = formatNumber(sparks)
      costLabel.replaceChildren(formatNumber(cost) + ' ', currencyIcon('sparks'))

      discountHint.hidden = !discounted
      if (discounted) {
        discountHint.replaceChildren(
          'Знижка новачка: крутки по ' + formatNumber(cost) + ' ',
          currencyIcon('sparks'),
          ' замість ' + formatNumber(fullCost) +
            ' — доки не випаде перша поні. Гарант 4★ не дасть шукати її надто довго.',
        )
      } else {
        discountHint.replaceChildren()
      }

      seriesCostLabel.replaceChildren(formatNumber(seriesCost) + ' ', currencyIcon('sparks'))

      // Головне непорозуміння гравців: «10 Іскр» прочиталося як «десять круток».
      // Тому кажемо прямо, скільки круток лежить у гаманці.
      const affordable = Math.floor(sparks / cost)
      affordLine.textContent = affordable > 0
        ? 'Одна крутка — ' + formatNumber(cost) + ' Іскор. У вас ' + formatNumber(sparks) +
          ' — це ' + formatNumber(affordable) + ' ' + pullWord(affordable) + '.'
        : 'Одна крутка — ' + formatNumber(cost) + ' Іскор. У вас ' + formatNumber(sparks) +
          ' — не вистачає ще ' + formatNumber(cost - sparks) + '.'

      pullButton.disabled = !canPull
      pullButton.title = canPull ? '' : 'Потрібно ' + formatNumber(cost) + ' Іскор Дружби'
      seriesButton.disabled = !canPullSeries
      seriesButton.title = canPullSeries
        ? seriesSize + ' круток підряд за ' + formatNumber(seriesCost) + ' Іскор'
        : 'Потрібно ' + formatNumber(seriesCost) + ' Іскор Дружби'
    },

    showHistory(records, stats) {
      historyStats.textContent = stats.total > 0
        ? `Усього ${stats.total} круток: 5★ — ${stats.five}, 4★ — ${stats.four}, 3★ — ${stats.three}`
        : 'Історія порожня — покрутіть банер.'

      // Найсвіжіше згори: гортати вниз за старим звичніше, ніж навпаки.
      const recent = [...records].sort((a, b) => b.at - a.at).slice(0, HISTORY_SHOWN)
      historyList.replaceChildren(...recent.map(renderRow))
    },
  }
}

/* ─────────── Склад банера ─────────── */

/** Подієва 5★ велика, дві банерні 4★ поруч — так само, як рахує ґача. */
function buildCast(): HTMLElement[] {
  const featured = Pony.findNonStandard(Pony.findByRarity(5))[0]
  const side = Pony.findNonStandard(Pony.findByRarity(4))

  const cards: HTMLElement[] = []
  if (featured) cards.push(castCard(featured, 'cast-main', true))

  if (side.length > 0) {
    const column = document.createElement('div')
    column.className = 'cast-side'
    column.append(...side.map(pony => castCard(pony, '', false)))
    cards.push(column)
  }
  return cards
}

function castCard(pony: Pony, extraClass: string, featured: boolean): HTMLElement {
  const card = document.createElement('div')
  card.className = ['cast', RARITY_CLASS[pony.rarity], extraClass].filter(Boolean).join(' ')
  card.title = pony.kindName + ' · підвищений шанс на цьому банері'

  const art = document.createElement('img')
  art.src = 'img/ponies/' + pony.id + '.png'
  art.alt = pony.name
  // Арта ще немає — лишаємо картку з самим підписом, без «битої» картинки.
  art.addEventListener('error', () => art.remove())

  const name = document.createElement('span')
  name.className = 'cast-name'
  name.textContent = pony.name

  const stars = document.createElement('span')
  stars.className = 'cast-stars'
  stars.textContent = '★'.repeat(pony.rarity)

  card.append(art, name, stars)

  if (featured) {
    const up = document.createElement('span')
    up.className = 'cast-up'
    up.textContent = 'UP!'
    card.appendChild(up)
  }
  return card
}

/* ─────────── Історія ─────────── */

const WHEN = new Intl.DateTimeFormat('uk', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

function renderRow(record: PullRecord): HTMLLIElement {
  const row = document.createElement('li')
  row.className = record.rarity === 3 ? 'history-row' : 'history-row ' + RARITY_CLASS[record.rarity]

  const star = document.createElement('span')
  star.className = 'row-star'
  star.textContent = record.rarity + '★'

  const what = document.createElement('span')
  what.className = 'row-what'

  if (record.rarity === 3) {
    const material = findMaterial(record.id)
    // Камінець іде всередину клітинки з назвою, а не окремим стовпцем:
    // інакше рядок із матеріалом мав би на одну колонку більше за решту.
    what.replaceChildren(
      ...(material ? [iconImage(stoneUrl(material), material.name), ' '] : []),
      material?.name ?? record.id,
    )
  } else {
    const pony = Pony.findById(record.id)
    what.textContent = pony?.name ?? record.id
    // Склад колись перейменували: підкажемо, ким ця поні була раніше.
    const former = formerNames(record.id)
    row.title = (record.standart ? 'стандартна' : 'банерна')
      + (former.length ? ' · раніше ' + former.join(', ') : '')
  }

  const when = document.createElement('span')
  when.className = 'row-when'
  when.textContent = WHEN.format(record.at)

  row.append(star, what, when)
  return row
}
