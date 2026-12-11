/* Точка входу сторінки навичок: гаманець із save.ts, древо з tree.ts,
   показ із view.ts. Сторінка відкривається лише після входу.

   Гаманець тут той самий, що й у клікері: купівля вузла одразу лягає
   в localStorage і йде в хмару. */

import { createAccount } from '../account/index.js'
import { createAccountBar } from '../account/ui/accountBar.js'
import { createDrawers } from '../shared/ui/drawers.js'
import { createNavDrawer } from '../shared/ui/nav.js'
import { requireSignIn } from '../account/ui/authGate.js'
import { adoptCloudSave, createGameSession } from '../clicker/save.js'
import { createCharacterMenu } from '../clicker/ui/characterMenu.js'
import { buildSkillTree } from './tree.js'
import { createSkillsView } from './view.js'

const account = createAccount()
const { game, cloud } = createGameSession(account)

createAccountBar(account, { beforeSignOut: () => cloud.flush() })
createDrawers([createNavDrawer()])
requireSignIn(account, user => startSkills(user.id))

async function startSkills(userId: string): Promise<void> {
  await adoptCloudSave(game, account, userId)

  // Картки створюються раніше за показ, тому кличемо його через обгортку.
  let render: () => void = () => {}
  const refresh = (): void => render()

  const skills = buildSkillTree(game, refresh)
  render = createSkillsView(game, skills)

  createCharacterMenu(game, refresh)
  render()
}
