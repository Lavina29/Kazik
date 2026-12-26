/* Заставка крутки: шість камінців злітаються до зоряного, той спалахує
   кольором рідкості — і з'являється приз.

   Нічого не вирішує. Що випало, рахує src/gacha, сюди приходить готовий
   результат. Малюнки лежать у public/img/, розмітка — у gacha.html,
   стилі — у styles/gacha.css. */

import type { PullResult } from '../gacha/duplicates.js'
import { stoneUrl } from '../materials/catalog.js'
import { ponyArtUrl } from '../ponies/art.js'
import { ponyNameOf } from '../ponies/pony.js'
import { el } from '../shared/dom.js'

/** Кольори рідкості — ті самі, що й у списку колекції. */
const RARITY_COLOR: Record<number, string> = { 5: '#f5b82e', 4: '#c08bff' }
const MATERIAL_COLOR = '#7fd8c0'

/** У скільки разів заставка прискорюється, коли її просять пропустити. */
const SKIP_RATE = 14

/** Тривалості фаз, мс. */
const SPIN_MS = 2000
const BURST_MS = 620
const PRIZE_MS = 540

export interface Reveal {
  /** Програти заставку. Проміс чекає, доки гравець її закриє. */
  play(result: PullResult): Promise<void>
  /**
   * Те саме для серії круток: заставка йде один раз — за найкращий приз,
   * а решта показується сіткою поруч. Десять заставок підряд ніхто не
   * досидів би до кінця.
   */
  playMany(results: readonly PullResult[]): Promise<void>
  /** Подивитися заставку за id поні, не витрачаючи Іскор. */
  preview(ponyId: string): Promise<void>
}

/** Те, що заставка показує в кінці: колір, малюнок і підпис. */
interface Prize {
  color: string
  /** малюнок: арт поні або камінець матеріалу */
  art?: string
  /** запасний знак, якщо малюнок не знайшовся */
  fallback: string
  caption: string
}

function prizeOf({ outcome, dupe }: PullResult): Prize {
  if (outcome.kind === 'material') {
    return {
      color: MATERIAL_COLOR,
      // Той самий камінець, що й на орбіті, — тільки великий і по центру.
      art: stoneUrl(outcome.material),
      fallback: '✦',
      caption: `${outcome.material.name} ×${outcome.amount}`,
    }
  }
  const { pony } = outcome
  return {
    color: RARITY_COLOR[pony.rarity] ?? MATERIAL_COLOR,
    art: ponyArtUrl(pony.id),
    fallback: '★'.repeat(pony.rarity),
    // Повторка підписана одразу під призом: саме там на неї дивляться.
    caption: `${'★'.repeat(pony.rarity)} ${pony.name}` +
      (dupe ? ` · повторка: ${dupe.material.name} ×${dupe.amount}` : ''),
  }
}

/** Рідкість призу одним числом: матеріал — завжди 3★. */
const rarityOf = ({ outcome }: PullResult): number =>
  outcome.kind === 'pony' ? outcome.pony.rarity : 3

/**
 * Найкращий приз серії — саме за ним іде заставка. Серед рівних виграє
 * нова поні: показати вперше вибиту цікавіше, ніж повторку.
 */
function bestOf(results: readonly PullResult[]): PullResult {
  return results.reduce((best, item) => {
    if (rarityOf(item) !== rarityOf(best)) return rarityOf(item) > rarityOf(best) ? item : best
    return best.dupe && !item.dupe ? item : best
  })
}

/** Один приз у сітці серії: малюнок і підпис, колір — за рідкістю. */
function gridItem(result: PullResult): HTMLLIElement {
  const prizeInfo = prizeOf(result)
  const item = document.createElement('li')
  item.className = 'reveal-cell'
  item.style.setProperty('--rarity', prizeInfo.color)

  if (prizeInfo.art) {
    const art = document.createElement('img')
    art.src = prizeInfo.art
    art.alt = ''
    // Малюнка немає — лишаємо зірочки, як і у великому призі.
    art.addEventListener('error', () => {
      art.hidden = true
      item.prepend(sign(prizeInfo.fallback))
    })
    item.appendChild(art)
  } else {
    item.appendChild(sign(prizeInfo.fallback))
  }

  const caption = document.createElement('span')
  caption.textContent = shortCaption(result)
  item.appendChild(caption)
  if (result.dupe) item.classList.add('is-dupe')
  return item
}

/** Підпис для клітинки сітки: довге речення туди не влізе. */
function shortCaption({ outcome, dupe }: PullResult): string {
  if (outcome.kind === 'material') return outcome.material.name + ' ×' + outcome.amount
  return outcome.pony.name + (dupe ? ' · ×' + dupe.amount : '')
}

function sign(text: string): HTMLSpanElement {
  const node = document.createElement('span')
  node.className = 'reveal-cell-sign'
  node.textContent = text
  return node
}

/* Камінці розганяються (кути між ключами ростуть) і схлопуються в центр. */
const SPIN: Keyframe[] = [
  { offset: 0, transform: 'rotate(0deg) scale(.5)', opacity: 0 },
  { offset: .14, transform: 'rotate(50deg) scale(1)', opacity: 1 },
  { offset: .70, transform: 'rotate(520deg) scale(1.06)', opacity: 1 },
  { offset: 1, transform: 'rotate(1200deg) scale(.03)', opacity: .85 },
]

const FLASH: Keyframe[] = [
  { transform: 'scale(.3)', opacity: 0 },
  { transform: 'scale(5)', opacity: .9, offset: .35 },
  { transform: 'scale(11)', opacity: 0 },
]

const CORE_IN: Keyframe[] = [
  { transform: 'scale(.15)', opacity: 0 },
  { transform: 'scale(1.3)', opacity: 1, offset: .5 },
  { transform: 'scale(1)', opacity: 1 },
]

const CORE_OUT: Keyframe[] = [
  { transform: 'scale(1)', opacity: 1 },
  { transform: 'scale(2.4)', opacity: 0 },
]

const PRIZE_IN: Keyframe[] = [
  { transform: 'translateY(24px) scale(.88)', opacity: 0 },
  { transform: 'translateY(0) scale(1)', opacity: 1 },
]

/** Одна фаза заставки: що, коли й доки рухається. */
interface Phase {
  node: Element
  frames: Keyframe[]
  delayMs: number
  durationMs: number
  /**
   * `both` — кадр «до початку» тримається з першої ж мілісекунди, тому приз
   * не може блимнути, доки черга не дійшла до нього. Друга анімація того
   * самого елемента бере `forwards`, інакше вона перебила б першу ще до свого
   * початку (обидві створені в один тік, виграє пізніша).
   */
  fill: FillMode
}

export function createReveal(): Reveal {
  const overlay = el('reveal')
  const orbit = el('revealOrbit')
  const core = el('revealCore')
  const flash = el('revealFlash')
  const prize = el('revealPrize')
  const art = el<HTMLImageElement>('revealArt')
  const fallback = el('revealFallback')
  const caption = el('revealName')
  const hint = el('revealHint')
  const grid = el('revealGrid')

  /* Уся заставка — один розклад: фази не чекають одна одну через проміси,
     а стоять на спільній шкалі часу. Тому пропуск прискорює їх усі разом
     і приз не може випередити камінці. */
  const phases: readonly Phase[] = [
    { node: orbit, frames: SPIN, delayMs: 0, durationMs: SPIN_MS, fill: 'both' },
    { node: flash, frames: FLASH, delayMs: SPIN_MS, durationMs: BURST_MS, fill: 'both' },
    { node: core, frames: CORE_IN, delayMs: SPIN_MS, durationMs: BURST_MS, fill: 'both' },
    { node: core, frames: CORE_OUT, delayMs: SPIN_MS + BURST_MS, durationMs: PRIZE_MS, fill: 'forwards' },
    { node: prize, frames: PRIZE_IN, delayMs: SPIN_MS + BURST_MS, durationMs: PRIZE_MS, fill: 'both' },
  ]

  // Поважаємо системне «менше руху»: тоді приз показується одразу.
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let running: Animation[] = []
  /** Номер показу: новіший скасовує старіший, і той тихо виходить. */
  let latest = 0

  // Малюнка за таким іменем немає — показуємо зірочки рідкості замість зламаної
  // картинки. Джерело ставиться до орбіти, тож помилка встигає спрацювати
  // задовго до того, як приз зʼявиться на очах.
  art.addEventListener('error', () => {
    art.hidden = true
    fallback.hidden = false
  })

  // Клік не обриває заставку, а домотує її цілком — разом з усіма фазами.
  overlay.addEventListener('click', () => {
    for (const anim of running) anim.playbackRate = SKIP_RATE
  })

  async function show(prizeInfo: Prize, series: readonly PullResult[] = []): Promise<void> {
    const mine = ++latest
    for (const anim of running) anim.cancel()

    // Сітку наповнюємо до показу, але ховаємо: вона виїде після спалаху.
    grid.replaceChildren(...series.map(gridItem))
    grid.hidden = true

    overlay.style.setProperty('--rarity', prizeInfo.color)

    // Джерело ставимо до анімації — за дві секунди орбіти малюнок встигає завантажитись.
    if (prizeInfo.art) {
      art.src = prizeInfo.art
      art.hidden = false
    } else {
      art.hidden = true
      art.removeAttribute('src')
    }
    fallback.textContent = prizeInfo.fallback
    fallback.hidden = Boolean(prizeInfo.art)
    caption.textContent = prizeInfo.caption

    overlay.hidden = false
    hint.textContent = 'Клік — пропустити'

    running = phases.map(phase => phase.node.animate(phase.frames, {
      delay: calm.matches ? 0 : phase.delayMs,
      duration: calm.matches ? 1 : phase.durationMs,
      fill: phase.fill,
      easing: 'linear',
    }))

    // Скасування попереднього показу відхиляє його проміси — це не помилка.
    await Promise.all(running.map(anim => anim.finished)).catch(() => {})
    if (mine !== latest) return

    if (series.length) grid.hidden = false
    hint.textContent = 'Клік — далі'
    await new Promise<void>(resolve => overlay.addEventListener('click', () => resolve(), { once: true }))
    if (mine !== latest) return
    overlay.hidden = true
    grid.hidden = true
  }

  return {
    play: result => show(prizeOf(result)),
    playMany: results => results.length === 1
      ? show(prizeOf(results[0]!))
      : show(prizeOf(bestOf(results)), results),
    preview: ponyId => show({
      color: RARITY_COLOR[5]!,
      art: ponyArtUrl(ponyId),
      fallback: '★★★★★',
      caption: '★★★★★ ' + ponyNameOf(ponyId),
    }),
  }
}
