/* Точка входу вкладки івентів: з'єднує акаунт (src/account), список
   режимів (data/events.ts), сховище вибору (store.ts) і вікно (ui/view.ts).
   Як і решта сторінок, відкривається лише після входу — див. requireSignIn. */

import { createAccount } from '../account/index.js'
import { createAccountBar } from '../account/ui/accountBar.js'
import { requireSignIn } from '../account/ui/authGate.js'
import { createEventStore } from './store.js'
import { createEventsView } from './ui/view.js'

const account = createAccount()

createAccountBar(account)
requireSignIn(account, () => startEvents())

function startEvents(): void {
  const store = createEventStore()
  let activeId = store.load().id

  // Вибір зберігається одразу; клікер і банер підхоплять його при відкритті.
  const view = createEventsView(event => {
    store.save(event.id)
    activeId = event.id
    view.show(activeId)
  })

  view.show(activeId)
}
