/* Точка входу сторінки банера: з'єднує ґачу (src/gacha), історію
   (src/history), акаунт (src/account) і вікно (view.ts). */

import { createAccount } from '../account/index.js'
import { syncHistory } from '../account/sync.js'
import { createAccountBar } from '../account/ui/accountBar.js'
import { drop } from '../gacha/baner.js'
import { Pull } from '../gacha/core.js'
import { buildCollection, historyStats, recordPull } from '../history/collection.js'
import type { HistoryStore, PullRecord } from '../history/types.js'
import { createWebStore } from '../history/webStore.js'
import { el } from '../shared/dom.js'
import { createBanerView } from './view.js'

function startBaner(): void {
  const baner = new Pull()
  const store = createWebStore()
  const view = createBanerView()
  const account = createAccount()

  const refreshCollection = (): void => {
    const records = store.load()
    view.showCollection(buildCollection(records), historyStats(records))
  }

  /** Хто зараз увійшов (null — гість). */
  const currentUserId = (): string | null => {
    const state = account.getState()
    return state.status === 'user' ? state.user.id : null
  }

  /** Крут уже записано локально — тепер тихо відправляємо його в хмару. */
  const pushToCloud = (record: PullRecord | undefined): void => {
    const userId = record && currentUserId()
    if (!userId || !account.api) return
    account.api.remote.appendHistory(userId, [record])
      .catch(error => console.warn('Не вдалося відправити крут у хмару:', error))
  }

  createAccountBar(account, {
    async onSignedIn(user) {
      if (!account.api) return
      const result = await syncHistory(store, account.api.remote, user.id)
      refreshCollection()
      console.info(`Історію зведено: з хмари ${result.downloaded}, у хмару ${result.uploaded}, разом ${result.total}`)
    },
    onSignedOut: refreshCollection,
  })

  view.showPity(baner)
  refreshCollection()

  el<HTMLButtonElement>('pull').addEventListener('click', () => {
    const char = drop(baner)
    const record = recordPull(store, char)
    view.showResult(char)
    view.showPity(baner)
    refreshCollection()
    pushToCloud(record)
  })

  bindClearHistory(store, account, currentUserId, refreshCollection)

  el<HTMLButtonElement>('close').addEventListener('click', () => view.close())
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') view.close()
  })
}

function bindClearHistory(
  store: HistoryStore,
  account: ReturnType<typeof createAccount>,
  currentUserId: () => string | null,
  afterClear: () => void,
): void {
  el<HTMLButtonElement>('clearHistory').addEventListener('click', () => {
    store.clear()
    afterClear()

    const userId = currentUserId()
    if (userId && account.api) {
      account.api.remote.clearHistory(userId)
        .catch(error => console.warn('Не вдалося очистити історію в хмарі:', error))
    }
  })
}

startBaner()
