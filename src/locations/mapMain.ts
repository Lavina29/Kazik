/* Точка входу карти Еквестрії. Тут майже нічого немає: показати таблички
   локацій і відправити гравця на поле тієї, яку він обрав.

   Розстановка потрібна лише для підпису «скільки поні вже стоїть»,
   тому карта чекає на збереження з хмари так само, як і сторінка поля. */

import { createAccount } from '../account/index.js'
import { createAccountBar } from '../account/ui/accountBar.js'
import { createDrawers } from '../shared/ui/drawers.js'
import { createNavDrawer } from '../shared/ui/nav.js'
import { requireSignIn } from '../account/ui/authGate.js'
import { adoptCloudSave, createGameSession } from '../clicker/save.js'
import { locations } from './data/locations.js'
import { saveActiveLocation } from './store.js'
import { createHelp } from '../shared/ui/help.js'
import { locationHelp } from './ui/helpText.js'
import { renderMapPins } from './ui/mapView.js'

const account = createAccount()
const { game, cloud } = createGameSession(account)

createAccountBar(account, { beforeSignOut: () => cloud.flush() })
createDrawers([createNavDrawer()])
requireSignIn(account, user => startMap(user.id))

async function startMap(userId: string): Promise<void> {
  // Таблички малюються одразу з того, що вже лежить у браузері, —
  // карта не блимає порожніми підписами, поки їде хмара. Спершу вони,
  // і лише потім другорядна довідка.
  draw()
  createHelp(locationHelp, 'Як працюють локації')
  await adoptCloudSave(game, account, userId)
  draw()
}

function draw(): void {
  renderMapPins(locations, game.board, id => {
    saveActiveLocation(id)
    window.location.href = 'location.html?id=' + encodeURIComponent(id)
  })
}
