/* Точка входу сторінки банера: з'єднує ґачу (src/gacha), історію
   (src/history), гаманець (src/clicker/save.ts), акаунт і вікно (view.ts).
   Банер відкривається лише після входу — див. requireSignIn.

   Крутка коштує Іскри, а 3★ дає матеріал прокачки — і те, і те живе
   в тому самому збереженні, що й клікер. Там само лежать лічильники
   гаранта, тому вони переживають перехід між сторінками. */

import { createAccount } from '../account/index.js'
import { createHistoryUploader, type HistoryUploader } from '../account/historyQueue.js'
import { syncHistory } from '../account/sync.js'
import { createAccountBar } from '../account/ui/accountBar.js'
import { createDrawers } from '../shared/ui/drawers.js'
import { createHelp } from '../shared/ui/help.js'
import { createNavDrawer } from '../shared/ui/nav.js'
import { sound } from '../shared/ui/sound.js'
import { requireSignIn } from '../account/ui/authGate.js'
import type { AccountService } from '../account/service.js'
import { PULLS_PER_SERIES } from '../clicker/config.js'
import { adoptCloudSave, createGameSession } from '../clicker/save.js'
import { drop } from '../gacha/drop.js'
import { duplicateGift, type PullResult } from '../gacha/duplicates.js'
import { Pull } from '../gacha/core.js'
import { historyStats, ownedCollection, recordPulls } from '../history/collection.js'
import type { HistoryStore } from '../history/types.js'
import { createWebStore } from '../history/webStore.js'
import { el } from '../shared/dom.js'
import { onPageLeave } from '../shared/leaving.js'
import { createReveal } from './reveal.js'
import { banerHelp } from './helpText.js'
import { createBanerView } from './view.js'

const account = createAccount()
// Гаманець спільний із клікером: звідси беруться Іскри й сюди лягають матеріали.
const { game: wallet, cloud, onForeignSave } = createGameSession(account)

// Вихід чистить локальні дані, тому спершу дописуємо все в хмару.
let uploader: HistoryUploader | null = null
createAccountBar(account, {
  beforeSignOut: async () => {
    await uploader?.flush()
    await cloud.flush()
  },
})
createHelp(banerHelp, 'Як працює банер')
createDrawers([createNavDrawer(), { tab: 'historyTab', panel: 'historyDrawer' }])
requireSignIn(account, user => startBaner(user.id))

async function startBaner(userId: string): Promise<void> {
  const store = createWebStore()
  const view = createBanerView()
  const reveal = createReveal()
  uploader = createHistoryUploader(account, userId)

  // Гарант — це прогрес, тому піднімаємо його зі збереження, а не починаємо з нуля.
  let baner = Pull.restore(wallet.pity)

  const refreshHistory = (): void => {
    const records = store.load()
    // Поні в історії — отже, знижка новачка давно скінчилася. Матеріали не рахуємо.
    if (records.some(record => record.rarity !== 3)) wallet.notePonyPulled()
    view.showHistory(records, historyStats(records))
  }
  const refreshWallet = (): void => {
    view.showWallet({
      sparks: wallet.sparksOfFriendship,
      cost: wallet.pullCost,
      fullCost: wallet.fullPullCost,
      discounted: wallet.hasNewbieDiscount,
      canPull: wallet.canPull(),
      seriesSize: PULLS_PER_SERIES,
      seriesCost: wallet.pullCost * PULLS_PER_SERIES,
      canPullSeries: wallet.canPullMany(PULLS_PER_SERIES),
    })
  }

  view.showPity(baner)
  refreshHistory()
  refreshWallet()

  // Свіжіший стан з іншої сторінки чи вкладки: лічильники гаранта лежать
  // саме там, тому банер піднімає їх наново, а не крутить далі по своїх.
  onForeignSave(() => {
    baner = Pull.restore(wallet.pity)
    view.showPity(baner)
    refreshWallet()
  })

  // Після входу зводимо з хмарою і гаманець, і історію круток.
  await adoptCloudSave(wallet, account, userId)
  baner = Pull.restore(wallet.pity) // хмарне збереження могло виявитись свіжішим
  view.showPity(baner)
  refreshWallet()
  await adoptCloudHistory(store, account, userId, refreshHistory)

  /**
   * Серія круток. Платимо покруточно, бо знижка новачка згасає на першій
   * поні й решта серії дорожчає — тому серія може чесно обірватися на
   * півдорозі, а не списати більше, ніж є.
   */
  function pullTimes(count: number): PullResult[] {
    const results: PullResult[] = []
    // Кого вже маємо — на початок серії. Усередині серії список росте сам:
    // друга однакова поні в тій самій десятці теж повторка.
    const owned = new Set(ownedCollection(store.load()).map(entry => entry.id))

    for (let i = 0; i < count; i++) {
      if (!wallet.payForPull()) break
      const outcome = drop(baner)

      if (outcome.kind === 'material') {
        wallet.addMaterial(outcome.material.id, outcome.amount)
        results.push({ outcome })
        continue
      }

      wallet.notePonyPulled() // перша поні закриває знижку новачка
      if (owned.has(outcome.pony.id)) {
        // Повторка: замість нічого дає «свій» матеріал саме цієї поні.
        const dupe = duplicateGift(outcome.pony)
        wallet.addMaterial(dupe.material.id, dupe.amount)
        results.push({ outcome, dupe })
      } else {
        owned.add(outcome.pony.id)
        results.push({ outcome })
      }
    }
    // Лічильники гаранта змінились — одразу в збереження.
    if (results.length) wallet.setPity(baner.serialize())
    return results
  }

  function pullAndShow(count: number): void {
    const results = pullTimes(count)
    if (!results.length) {
      refreshWallet()
      return
    }

    // В історію йде кожна крутка, матеріали теж (їхня рідкість — 3★).
    const outcomes = results.map(result => result.outcome)
    for (const record of recordPulls(store, outcomes)) uploader?.add(record)

    view.showSeries(results, count)
    view.showPity(baner)
    refreshHistory()
    refreshWallet()

    sound().pull()

    // Записали — і лише тепер показуємо заставку: закрита на пів дорозі
    // вкладка вже не з'їсть крутку.
    void reveal.playMany(results)
  }

  el<HTMLButtonElement>('pull').addEventListener('click', () => pullAndShow(1))
  el<HTMLButtonElement>('pull10').addEventListener('click', () => pullAndShow(PULLS_PER_SERIES))

  bindClearHistory(store, account, userId, refreshHistory)

  // Подивитися заставку, не витрачаючи Іскор: gacha.html?preview=fallenstar
  const previewId = new URLSearchParams(location.search).get('preview')
  if (previewId) void reveal.preview(previewId)

  // Ідемо зі сторінки — дописуємо те, що ще чекає в чергах.
  onPageLeave(() => {
    void uploader?.flush()
    void cloud.flush()
  })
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
