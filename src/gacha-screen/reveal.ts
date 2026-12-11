/* Заставка крутки: шість камінців злітаються до зоряного, той спалахує
   кольором рідкості — і з'являється приз.

   Нічого не вирішує. Що випало, рахує src/gacha, сюди приходить готовий
   результат. Малюнки лежать у public/img/, розмітка — у gacha.html,
   стилі — у styles/gacha.css. */

import type { PullOutcome } from '../gacha/drop.js'
import { stoneUrl } from '../materials/catalog.js'
import { ponyNameOf } from '../ponies/pony.js'
import { el } from '../shared/dom.js'

/** Кольори рідкості — ті самі, що й у списку колекції. */
const RARITY_COLOR: Record<number, string> = { 5: '#f5b82e', 4: '#c08bff' }
const MATERIAL_COLOR = '#7fd8c0'

/** Файл арта за постійним id поні: 'velvet' -> img/ponies/velvet.png
    Саме за id, а не за іменем: підпис поні вільно переписують, і арт від
    цього губитись не повинен. Списку вести не треба — поклав малюнок під
    таким іменем, і він зʼявився. Файла немає — заставка мовчки покаже
    значок класу (див. обробник error). */
const artUrl = (ponyId: string): string => 'img/ponies/' + ponyId + '.png'

/** У скільки разів заставка прискорюється, коли її просять пропустити. */
const SKIP_RATE = 14

/** Тривалості фаз, мс. */
const SPIN_MS = 2000
const BURST_MS = 620
const PRIZE_MS = 540

export interface Reveal {
  /** Програти заставку. Проміс чекає, доки гравець її закриє. */
  play(outcome: PullOutcome): Promise<void>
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

function prizeOf(outcome: PullOutcome): Prize {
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
    art: artUrl(pony.id),
    fallback: '★'.repeat(pony.rarity),
    caption: `${'★'.repeat(pony.rarity)} ${pony.name}`,
  }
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

  async function show(prizeInfo: Prize): Promise<void> {
    const mine = ++latest
    for (const anim of running) anim.cancel()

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

    hint.textContent = 'Клік — далі'
    await new Promise<void>(resolve => overlay.addEventListener('click', () => resolve(), { once: true }))
    if (mine !== latest) return
    overlay.hidden = true
  }

  return {
    play: outcome => show(prizeOf(outcome)),
    preview: ponyId => show({
      color: RARITY_COLOR[5]!,
      art: artUrl(ponyId),
      fallback: '★★★★★',
      caption: '★★★★★ ' + ponyNameOf(ponyId),
    }),
  }
}
