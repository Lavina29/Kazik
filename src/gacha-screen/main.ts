/* Точка входу сторінки банера: з'єднує ґачу (src/gacha), історію
   (src/history), гаманець (src/clicker/save.ts), акаунт і вікно (view.ts).
   Банер відкривається лише після входу — див. requireSignIn.

   Крутка коштує Іскри, а 3★ дає матеріал прокачки — і те, і те живе
   в тому самому збереженні, що й клікер. */

import { createAccount } from '../account/index.js'
import { syncHistory } from '../account/sync.js'
import { createAccountBar } from '../account/ui/accountBar.js'
import { requireSignIn } from '../account/ui/authGate.js'
import type { AccountService } from '../account/service.js'
import { adoptCloudSave, createGameSession } from '../clicker/save.js'
import { drop, ponyOf } from '../gacha/drop.js'
import { Pull } from '../gacha/core.js'
import { buildCollection, historyStats, recordPull } from '../history/collection.js'
import type { HistoryStore, PullRecord } from '../history/types.js'
import { createWebStore } from '../history/webStore.js'
import { el } from '../shared/dom.js'
import { createReveal } from './reveal.js'
import { createBanerView } from './view.js'

const account = createAccount()
// Гаманець спільний із клікером: звідси беруться Іскри й сюди лягають матеріали.
const { game: wallet, cloud } = createGameSession(account)

createAccountBar(account, { beforeSignOut: () => cloud.flush() })
requireSignIn(account, user => startBaner(user.id))

async function startBaner(userId: string): Promise<void> {
  const baner = new Pull()
  const store = createWebStore()
  const view = createBanerView()
  const reveal = createReveal()

  const refreshCollection = (): void => {
    const records = store.load()
    // В історії вже є поні — отже, знижка новачка давно скінчилася.
    if (records.length > 0) wallet.notePonyPulled()
    view.showCollection(buildCollection(records), historyStats(records))
  }
  const refreshWallet = (): void => {
    view.showWallet({
      sparks: wallet.sparksOfFriendship,
      cost: wallet.pullCost,
      fullCost: wallet.fullPullCost,
      discounted: wallet.hasNewbieDiscount,
      canPull: wallet.canPull(),
    })
  }

  view.showPity(baner)
  refreshCollection()
  refreshWallet()

  // Після входу зводимо з хмарою і гаманець, і історію круток.
  await adoptCloudSave(wallet, account, userId)
  refreshWallet()
  await adoptCloudHistory(store, account, userId, refreshCollection)

  el<HTMLButtonElement>('pull').addEventListener('click', () => {
    // Спершу платимо: не вистачило Іскор — крутка не відбувається.
    if (!wallet.payForPull()) {
      refreshWallet()
      return
    }
    const outcome = drop(baner)
    if (outcome.kind === 'material') wallet.addMaterial(outcome.material.id, outcome.amount)
    else wallet.notePonyPulled() // перша поні закриває знижку новачка

    const record = recordPull(store, ponyOf(outcome))
    view.showResult(outcome)
    view.showPity(baner)
    refreshCollection()
    refreshWallet()
    pushToCloud(account, userId, record)

    // Записали — і лише тепер показуємо заставку: закрита на пів дорозі
    // вкладка вже не з'їсть крутку.
    void reveal.play(outcome)
  })

  bindClearHistory(store, account, userId, refreshCollection)

  // Подивитися заставку, не витрачаючи Іскор: gacha.html?preview=Fallenstar
  const previewName = new URLSearchParams(location.search).get('preview')
  if (previewName) void reveal.preview(previewName)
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
