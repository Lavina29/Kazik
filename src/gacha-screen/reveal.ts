/* Заставка крутки: шість камінців злітаються до зоряного, той спалахує
   кольором рідкості — і з'являється приз.

   Нічого не вирішує. Що випало, рахує src/gacha, сюди приходить готовий
   результат. Малюнки лежать у public/img/, розмітка — у gacha.html,
   стилі — у styles/gacha.css. */

import type { PullOutcome } from '../gacha/drop.js'
import { el } from '../shared/dom.js'

/** Кольори рідкості — ті самі, що й у списку колекції. */
const RARITY_COLOR: Record<number, string> = { 5: '#f5b82e', 4: '#c08bff' }
const MATERIAL_COLOR = '#7fd8c0'

/** Файл арта за іменем поні: «Velvet Rose» -> img/ponies/velvet-rose.png
    Списку вести не треба: поклав малюнок під такою назвою — і він з'явився.
    Файла немає — заставка мовчки покаже значок класу (див. обробник error). */
const artUrl = (name: string): string =>
  'img/ponies/' + name.toLowerCase().replace(/\s+/g, '-') + '.png'

/** У скільки разів заставка прискорюється, коли її просять пропустити. */
const SKIP_RATE = 14

/** Тривалості фаз, мс. */
const SPIN_MS = 2000
const BURST_MS = 620
const PRIZE_MS = 540

export interface Reveal {
  /** Програти заставку. Проміс чекає, доки гравець її закриє. */
  play(outcome: PullOutcome): Promise<void>
  /** Подивитися заставку на ім'я поні, не витрачаючи Іскор. */
  preview(name: string): Promise<void>
}

/** Те, що заставка показує в кінці: колір, малюнок і підпис. */
interface Prize {
  color: string
  /** малюнок поні; у матеріалу його немає ніколи */
  art?: string
  /** запасний значок: у матеріалу — завжди, у поні — якщо малюнок не знайшовся */
  emoji: string
  caption: string
}

function prizeOf(outcome: PullOutcome): Prize {
  if (outcome.kind === 'material') {
    return {
      color: MATERIAL_COLOR,
      emoji: outcome.material.icon,
      caption: `${outcome.material.name} ×${outcome.amount}`,
    }
  }
  const { pony } = outcome
  return {
    color: RARITY_COLOR[pony.rarity] ?? MATERIAL_COLOR,
    art: artUrl(pony.name),
    emoji: pony.icon,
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

export function createReveal(): Reveal {
  const overlay = el('reveal')
  const orbit = el('revealOrbit')
  const core = el('revealCore')
  const flash = el('revealFlash')
  const prize = el('revealPrize')
  const art = el<HTMLImageElement>('revealArt')
  const emoji = el('revealEmoji')
  const caption = el('revealName')
  const hint = el('revealHint')

  // Поважаємо системне «менше руху»: тоді приз показується одразу.
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let live: Animation[] = []

  const animate = (node: Element, frames: Keyframe[], durationMs: number): Promise<void> => {
    const anim = node.animate(frames, {
      duration: calm.matches ? 1 : durationMs,
      fill: 'forwards',
      easing: 'linear',
    })
    live.push(anim)
    return anim.finished.then(() => { live = live.filter(other => other !== anim) })
  }

  // Малюнка за таким іменем немає — показуємо значок класу замість зламаної
  // картинки. Джерело ставиться до орбіти, тож помилка встигає спрацювати
  // задовго до того, як приз з'явиться на очах.
  art.addEventListener('error', () => {
    art.hidden = true
    emoji.hidden = false
  })

  // Клік під час заставки не обриває її, а домотує — тому нічого не ламається.
  overlay.addEventListener('click', () => {
    for (const anim of live) anim.playbackRate = SKIP_RATE
  })

  const reset = (): void => {
    live = []
    for (const node of [orbit, core, flash, prize]) {
      for (const anim of node.getAnimations()) anim.cancel()
    }
  }

  async function show(prizeInfo: Prize): Promise<void> {
    reset()
    overlay.style.setProperty('--rarity', prizeInfo.color)

    // Джерело ставимо до анімації — за дві секунди орбіти малюнок встигає завантажитись.
    if (prizeInfo.art) {
      art.src = prizeInfo.art
      art.hidden = false
    } else {
      art.hidden = true
      art.removeAttribute('src')
    }
    emoji.textContent = prizeInfo.emoji
    emoji.hidden = Boolean(prizeInfo.art)
    caption.textContent = prizeInfo.caption

    overlay.hidden = false
    hint.textContent = 'Клік — пропустити'

    await animate(orbit, SPIN, SPIN_MS)
    await Promise.all([
      animate(flash, FLASH, BURST_MS),
      animate(core, CORE_IN, BURST_MS),
    ])
    await Promise.all([
      animate(core, CORE_OUT, PRIZE_MS),
      animate(prize, PRIZE_IN, PRIZE_MS),
    ])

    hint.textContent = 'Клік — далі'
    await new Promise<void>(resolve => overlay.addEventListener('click', () => resolve(), { once: true }))
    overlay.hidden = true
  }

  return {
    play: outcome => show(prizeOf(outcome)),
    preview: name => show({
      color: RARITY_COLOR[5]!,
      art: artUrl(name),
      emoji: '🦄',
      caption: '★★★★★ ' + name,
    }),
  }
}
