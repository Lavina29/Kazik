/* Бокові шухляди сторінки локації: ліворуч — куди переїхати,
   праворуч — баффи. Обидві закриті, поки їх не покличуть, і більш ніж
   одна водночас не відкривається — інакше вони перекрили б поле.

   Знає лише про розмітку: хто кого відкриває. Що всередині — не його справа. */

import { el } from '../../shared/dom.js'

export interface Drawers {
  /** Чи відкрита хоч одна шухляда. */
  anyOpen(): boolean
  closeAll(): void
}

interface Panel {
  tab: HTMLElement
  panel: HTMLElement
}

/**
 * Зв'язати вкладки, шухляди й затемнення під ними.
 * @param pairs id вкладки та id шухляди
 */
export function createDrawers(pairs: readonly { tab: string; panel: string }[]): Drawers {
  const veil = el<HTMLButtonElement>('drawerVeil')
  const items: Panel[] = pairs.map(pair => ({ tab: el(pair.tab), panel: el(pair.panel) }))

  function setOpen(item: Panel, open: boolean): void {
    item.panel.dataset.open = String(open)
    item.panel.setAttribute('aria-hidden', String(!open))
    item.tab.setAttribute('aria-expanded', String(open))
    veil.hidden = !items.some(other => other.panel.dataset.open === 'true')
  }

  function closeAll(): void {
    for (const item of items) setOpen(item, false)
  }

  for (const item of items) {
    item.tab.addEventListener('click', () => {
      const open = item.panel.dataset.open === 'true'
      closeAll()
      setOpen(item, !open)
    })
  }

  for (const button of document.querySelectorAll<HTMLButtonElement>('.drawer-close')) {
    button.addEventListener('click', closeAll)
  }
  veil.addEventListener('click', closeAll)

  return {
    anyOpen: () => items.some(item => item.panel.dataset.open === 'true'),
    closeAll,
  }
}
