/* Смужка акаунта всередині гри: хто увійшов і кнопка виходу.
   Форма входу живе окремо, у воротах (authGate.ts). */

import { clearLocalGameData } from '../../shared/localData.js'
import { forgetStartScreen } from './startScreen.js'
import { el } from '../../shared/dom.js'
import type { AccountService } from '../service.js'

export interface AccountBarHandlers {
  /** Останній шанс дописати щось у хмару перед виходом. */
  beforeSignOut?(): Promise<void> | void
}

export function createAccountBar(service: AccountService, handlers: AccountBarHandlers = {}): void {
  const status = el('accountStatus')
  const action = el<HTMLButtonElement>('accountAction')

  service.subscribe(state => {
    status.textContent = state.status === 'user' ? state.user.name : ''
  })

  action.addEventListener('click', () => void signOut())

  async function signOut(): Promise<void> {
    action.disabled = true
    try {
      await handlers.beforeSignOut?.()
      await service.logout()
    } catch (error) {
      console.warn('Вихід із помилкою:', error)
    }
    // Локальні дані належать браузеру, а не акаунту: прибираємо, щоб
    // прогрес не перейшов до наступного, хто увійде тут же. Привітання
    // теж забуваємо — наступного зустрінемо його власним іменем.
    clearLocalGameData()
    forgetStartScreen()
    location.reload()
  }
}
