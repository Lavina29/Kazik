/* Точка входу сторінки навичок: гаманець із save.ts, древо та показ
   із view.ts. Сторінка відкривається лише після входу.

   Гаманець тут той самий, що й у клікері: купівля вузла одразу лягає
   в localStorage і йде в хмару. */

import { createAccount } from '../account/index.js'
import { createAccountBar } from '../account/ui/accountBar.js'
import { createDrawers } from '../shared/ui/drawers.js'
import { createNavDrawer } from '../shared/ui/nav.js'
import { requireSignIn } from '../account/ui/authGate.js'
import { adoptCloudSave, createGameSession } from '../clicker/save.js'
import { createCharacterMenu } from '../clicker/ui/characterMenu.js'
import { createSkillsView } from './view.js'

const account = createAccount()
const { game, cloud } = createGameSession(account)

createAccountBar(account, { beforeSignOut: () => cloud.flush() })
createDrawers([createNavDrawer(), { tab: 'buffTab', panel: 'buffDrawer' }])
requireSignIn(account, user => startSkills(user.id))

async function startSkills(userId: string): Promise<void> {
  await adoptCloudSave(game, account, userId)

  const view = createSkillsView(game)
  // Інша поні — інші гілки на екрані, тому після вибору малюємо все заново.
  createCharacterMenu(game, () => view.render())
  view.render()
}
