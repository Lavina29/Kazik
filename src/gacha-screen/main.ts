/* Точка входу сторінки банера: з'єднує ґачу (src/gacha), історію
   (src/history), акаунт (src/account) і вікно (view.ts).
   Банер відкривається лише після входу — див. requireSignIn. */

import { createAccount } from '../account/index.js'
import { syncHistory } from '../account/sync.js'
import { createAccountBar } from '../account/ui/accountBar.js'
import { requireSignIn } from '../account/ui/authGate.js'
import type { AccountService } from '../account/service.js'
import { bannerRates } from '../events/catalog.js'
import { createEventStore } from '../events/store.js'
import { showActiveEvent } from '../events/ui/badge.js'
import { drop } from '../gacha/drop.js'
import { Pull } from '../gacha/core.js'
import { buildCollection, historyStats, recordPull } from '../history/collection.js'
import type { HistoryStore, PullRecord } from '../history/types.js'
import { createWebStore } from '../history/webStore.js'
import { el } from '../shared/dom.js'
import { createBanerView } from './view.js'

const account = createAccount()
const activeEvent = createEventStore().load()

createAccountBar(account)
showActiveEvent(activeEvent)
requireSignIn(account, user => startBaner(user.id))

async function startBaner(userId: string): Promise<void> {
  // Шанси беремо з активного івенту: у звичайному режимі вони базові.
  const baner = new Pull(bannerRates(activeEvent))
  const store = createWebStore()
  const view = createBanerView()

  const refreshCollection = (): void => {
    const records = store.load()
    view.showCollection(buildCollection(records), historyStats(records))
  }

  view.showPity(baner)
  refreshCollection()
  await adoptCloudHistory(store, account, userId, refreshCollection)

  el<HTMLButtonElement>('pull').addEventListener('click', () => {
    const char = drop(baner)
    const record = recordPull(store, char)
    view.showResult(char)
    view.showPity(baner)
    refreshCollection()
    pushToCloud(account, userId, record)
  })

  bindClearHistory(store, account, userId, refreshCollection)
}

/** Звести локальну історію з хмарною одразу після входу. */
async function adoptCloudHistory(
  store: HistoryStore,
  service: AccountService,
  userId: string,
  afterSync: () => void,
): Promise<void> {
  if (!service.api) return
  try {
    const result = await syncHistory(store, service.api.remote, userId)
    afterSync()
    console.info(`Історію зведено: з хмари ${result.downloaded}, у хмару ${result.uploaded}, разом ${result.total}`)
  } catch (error) {
    console.warn('Не вдалося звести історію з хмарою:', error)
  }
}

/** Крут уже записано локально — тепер тихо відправляємо його в хмару. */
function pushToCloud(service: AccountService, userId: string, record: PullRecord | undefined): void {
  if (!record || !service.api) return
  service.api.remote.appendHistory(userId, [record])
    .catch(error => console.warn('Не вдалося відправити крут у хмару:', error))
}

function bindClearHistory(
  store: HistoryStore,
  service: AccountService,
  userId: string,
  afterClear: () => void,
): void {
  el<HTMLButtonElement>('clearHistory').addEventListener('click', () => {
    store.clear()
    afterClear()
    service.api?.remote.clearHistory(userId)
      .catch(error => console.warn('Не вдалося очистити історію в хмарі:', error))
  })
}
