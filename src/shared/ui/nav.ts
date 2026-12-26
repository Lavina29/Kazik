/* Бокове меню сайту: посилання на інші сторінки гри.

   Раніше вони стояли смужкою над грою і з'їдали верх екрана на кожній
   сторінці. Тепер лежать у лівій шухляді: відкрив, перейшов, закрив.

   Розмітку модуль робить сам, бо вона всюди однакова — сторінкам
   лишається тільки покликати. Заразом меню не зникає, якщо браузер
   віддав стару сторінку з новим js. */

import type { DrawerPair } from './drawers.js'
import { sound } from './sound.js'

interface Page {
  href: string
  label: string
}

/** Усі сторінки гри в тому порядку, у якому їх зручно обходити. */
const PAGES: readonly Page[] = [
  { href: 'index.html', label: 'Клікер' },
  { href: 'gacha.html', label: 'Банер' },
  { href: 'skills.html', label: 'Навички' },
  { href: 'locations.html', label: 'Локації' },
]

/** Ім'я відкритої сторінки; для кореня сайту це index.html. */
function currentPage(): string {
  const name = window.location.pathname.split('/').pop()
  return name && name.endsWith('.html') ? name : 'index.html'
}

/**
 * Посилання на решту сторінок — без тієї, що вже відкрита.
 * @param heading підпис над списком; без нього список іде без підпису
 */
export function navLinks(heading?: string): HTMLElement {
  const nav = document.createElement('nav')
  nav.className = 'nav-list'
  nav.setAttribute('aria-label', 'Сторінки гри')

  if (heading !== undefined) {
    const title = document.createElement('h4')
    title.textContent = heading
    nav.appendChild(title)
  }

  const here = currentPage()
  for (const page of PAGES) {
    if (page.href === here) continue
    const link = document.createElement('a')
    link.className = 'nav-link'
    link.href = page.href
    link.textContent = page.label
    nav.appendChild(link)
  }
  return nav
}

/**
 * Окрема ліва шухляда з меню. Відкриттям завідує createDrawers — на
 * сторінці можуть бути й інші шухляди, а разом вони не відкриваються.
 * @returns пара «вкладка — шухляда» для createDrawers
 */
export function createNavDrawer(): DrawerPair {
  ensureVeil()

  const tab = document.createElement('button')
  tab.className = 'drawer-tab drawer-tab--left'
  tab.id = 'navTab'
  tab.type = 'button'
  tab.textContent = 'Меню'
  tab.setAttribute('aria-expanded', 'false')
  tab.setAttribute('aria-controls', 'navDrawer')

  const drawer = document.createElement('aside')
  drawer.className = 'parchment drawer drawer--left'
  drawer.id = 'navDrawer'
  drawer.dataset.open = 'false'
  drawer.setAttribute('aria-hidden', 'true')

  const head = document.createElement('div')
  head.className = 'drawer-head'

  const title = document.createElement('h2')
  title.textContent = 'Куди далі'

  const close = document.createElement('button')
  close.type = 'button'
  close.className = 'drawer-close'
  close.textContent = '✕'
  close.setAttribute('aria-label', 'Закрити')

  head.append(title, close)
  drawer.append(head, navLinks())
  document.body.append(tab, drawer)
  fillDrawerFoot(drawer)

  return { tab: 'navTab', panel: 'navDrawer' }
}

/**
 * Підвал шухляди: перемикач звуку й кнопка виходу. Обидва потрібні на
 * кожній сторінці й жодного разу — посеред гри, тому живуть тут, унизу.
 *
 * Кнопка виходу не створюється наново, а переїжджає з розмітки разом зі
 * своїм слухачем, тому кликати треба після createAccountBar — інакше
 * вона приїде мовчазною.
 */
export function fillDrawerFoot(drawer: HTMLElement): void {
  const action = document.getElementById('accountAction')
  if (!action) {
    console.warn('Кнопки виходу на сторінці немає — лишаємо меню без неї. Спробуйте оновити сторінку з Ctrl+F5.')
    return
  }

  // Поза смужкою акаунта вигляд кнопці дає вже свій клас, а не сусіди.
  action.classList.add('parch-button')

  const foot = document.createElement('div')
  foot.className = 'drawer-foot'
  foot.append(soundToggle(), action)

  drawer.classList.add('drawer--with-foot')
  drawer.appendChild(foot)
}

/** Перемикач звуку. Стоїть у меню, бо потрібен на кожній сторінці. */
function soundToggle(): HTMLElement {
  const box = document.createElement('p')
  box.className = 'nav-sound'

  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'parch-button'
  const show = (on: boolean): void => {
    button.textContent = on ? 'Звук: увімкнено' : 'Звук: вимкнено'
    button.setAttribute('aria-pressed', String(on))
  }
  show(sound().isOn())
  button.addEventListener('click', () => show(sound().toggle()))

  box.appendChild(button)
  return box
}

/** Затемнення під шухлядою спільне на всю сторінку: на полі воно вже є. */
function ensureVeil(): void {
  if (document.getElementById('drawerVeil')) return

  const veil = document.createElement('button')
  veil.className = 'drawer-veil'
  veil.id = 'drawerVeil'
  veil.type = 'button'
  veil.hidden = true
  veil.setAttribute('aria-label', 'Закрити бокове меню')
  document.body.appendChild(veil)
}
