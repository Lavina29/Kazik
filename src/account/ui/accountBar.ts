/* Панель акаунта: хто увійшов, кнопка входу/виходу та форма.
   Однакова для обох сторінок — відрізняються лише кольори в CSS. */

import { el } from '../../shared/dom.js'
import type { AccountService } from '../service.js'
import type { AccountState, AccountUser } from '../types.js'

type Mode = 'login' | 'register'

export interface AccountBarHandlers {
  /** Викликається після успішного входу чи реєстрації — час синхронізувати дані. */
  onSignedIn?(user: AccountUser): void | Promise<void>
  /** Після виходу. */
  onSignedOut?(): void
}

const STATUS_TEXT: Record<AccountState['status'], string> = {
  unconfigured: 'Акаунти не налаштовані — усе зберігається лише в цьому браузері',
  loading: 'Перевіряємо сесію…',
  guest: 'Гість — прогрес лише в цьому браузері',
  user: '',
}

export function createAccountBar(service: AccountService, handlers: AccountBarHandlers = {}): void {
  const status = el('accountStatus')
  const action = el<HTMLButtonElement>('accountAction')
  const backdrop = el('accountDialog')
  const form = el<HTMLFormElement>('accountForm')
  const title = el('accountFormTitle')
  const nameRow = el('accountNameRow')
  const nameInput = el<HTMLInputElement>('accountName')
  const emailInput = el<HTMLInputElement>('accountEmail')
  const passwordInput = el<HTMLInputElement>('accountPassword')
  const submit = el<HTMLButtonElement>('accountSubmit')
  const switchButton = el<HTMLButtonElement>('accountSwitch')
  const errorBox = el('accountError')

  let mode: Mode = 'login'

  const showError = (text: string): void => {
    errorBox.textContent = text
    errorBox.hidden = !text
  }

  const applyMode = (): void => {
    const isRegister = mode === 'register'
    title.textContent = isRegister ? 'Реєстрація' : 'Вхід'
    submit.textContent = isRegister ? 'Зареєструватися' : 'Увійти'
    switchButton.textContent = isRegister ? 'Уже маю акаунт — увійти' : 'Немає акаунта? Зареєструватися'
    nameRow.hidden = !isRegister
    nameInput.required = isRegister
    passwordInput.autocomplete = isRegister ? 'new-password' : 'current-password'
    showError('')
  }

  const openDialog = (): void => {
    applyMode()
    backdrop.hidden = false
    emailInput.focus()
  }

  const closeDialog = (): void => {
    backdrop.hidden = true
    form.reset()
    showError('')
  }

  const setBusy = (busy: boolean): void => {
    submit.disabled = busy
    submit.textContent = busy ? 'Зачекайте…' : mode === 'register' ? 'Зареєструватися' : 'Увійти'
  }

  service.subscribe(state => {
    status.textContent = state.status === 'user' ? state.user.name : STATUS_TEXT[state.status]
    action.hidden = state.status === 'unconfigured' || state.status === 'loading'
    action.textContent = state.status === 'user' ? 'Вийти' : 'Увійти'
    if (state.status === 'user') closeDialog()
  })

  action.addEventListener('click', () => {
    if (service.getState().status === 'user') {
      void service.logout().then(() => handlers.onSignedOut?.())
      return
    }
    openDialog()
  })

  switchButton.addEventListener('click', () => {
    mode = mode === 'login' ? 'register' : 'login'
    applyMode()
  })

  el<HTMLButtonElement>('accountCancel').addEventListener('click', closeDialog)
  backdrop.addEventListener('click', event => {
    if (event.target === backdrop) closeDialog()
  })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !backdrop.hidden) closeDialog()
  })

  form.addEventListener('submit', event => {
    event.preventDefault()
    void signIn()
  })

  async function signIn(): Promise<void> {
    const email = emailInput.value.trim()
    const password = passwordInput.value
    const name = nameInput.value.trim() || email

    setBusy(true)
    showError('')
    try {
      if (mode === 'register') await service.register({ email, password, name })
      else await service.login({ email, password })

      const state = service.getState()
      if (state.status === 'user') await handlers.onSignedIn?.(state.user)
      closeDialog()
    } catch (error) {
      showError(error instanceof Error ? error.message : String(error))
    } finally {
      setBusy(false)
    }
  }
}
