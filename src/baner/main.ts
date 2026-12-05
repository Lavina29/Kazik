/* Точка входу сторінки банера: з'єднує ґачу (src/gacha) з вікном (view.ts). */

import { drop } from '../gacha/baner.js'
import { Pull } from '../gacha/core.js'
import { el } from '../shared/dom.js'
import { createBanerView } from './view.js'

function startBaner(): void {
  const baner = new Pull()
  const view = createBanerView()
  view.showPity(baner)

  el<HTMLButtonElement>('pull').addEventListener('click', () => {
    view.showResult(drop(baner))
    view.showPity(baner)
  })

  el<HTMLButtonElement>('close').addEventListener('click', () => view.close())
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') view.close()
  })
}

startBaner()
