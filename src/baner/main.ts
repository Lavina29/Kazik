/* Точка входу сторінки банера: з'єднує ґачу (src/gacha), історію
   (src/history) і вікно (view.ts). */

import { drop } from '../gacha/baner.js'
import { Pull } from '../gacha/core.js'
import { buildCollection, historyStats, recordPull } from '../history/collection.js'
import { createWebStore } from '../history/webStore.js'
import type { HistoryStore } from '../history/types.js'
import { el } from '../shared/dom.js'
import { createBanerView } from './view.js'

function startBaner(): void {
  const baner = new Pull()
  const store = createWebStore()
  const view = createBanerView()

  const refreshCollection = (): void => {
    const records = store.load()
    view.showCollection(buildCollection(records), historyStats(records))
  }

  view.showPity(baner)
  refreshCollection()

  el<HTMLButtonElement>('pull').addEventListener('click', () => {
    const char = drop(baner)
    recordPull(store, char)
    view.showResult(char)
    view.showPity(baner)
    refreshCollection()
  })

  bindClearHistory(store, refreshCollection)

  el<HTMLButtonElement>('close').addEventListener('click', () => view.close())
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') view.close()
  })
}

function bindClearHistory(store: HistoryStore, afterClear: () => void): void {
  el<HTMLButtonElement>('clearHistory').addEventListener('click', () => {
    store.clear()
    afterClear()
  })
}

startBaner()
