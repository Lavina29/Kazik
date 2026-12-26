/* Екран входу. Поки гравець не увійшов, гри не видно: сторінка показує
   форму, а #app лишається схованим. Гостьового режиму більше немає —
   увесь прогрес живе в акаунті. */

import { el } from '../../shared/dom.js'
import type { AccountService } from '../service.js'
import type { AccountUser } from '../types.js'
import { needsStartScreen, showStartScreen } from './startScreen.js'

type Mode = 'login' | 'register'

const MESSAGES = {
  loading: 'Перевіряємо сесію…',
  guest: 'Щоб грати, увійдіть в акаунт — прогрес зберігається у хмарі.',
  unconfigured: 'Акаунти не налаштовані: впишіть projectId у appwrite-config.js (див. docs/appwrite.md).',
}

/**
 * Показує гру лише після входу.
 * @param onReady — викликається один раз, коли гравець увійшов
 */
export function requireSignIn(service: AccountService, onReady: (user: AccountUser) => void | Promise<void>): void {
  const gate = el('authGate')
  const app = el('app')
  const message = el('authGateMessage')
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
  let started = false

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

  const setBusy = (busy: boolean): void => {
    submit.disabled = busy
    if (busy) submit.textContent = 'Зачекайте…'
    else submit.textContent = mode === 'register' ? 'Зареєструватися' : 'Увійти'
  }

  service.subscribe(state => {
    if (state.status === 'user') {
      if (started) return
      started = true
      // Гра готується за ширмою: поки гравець читає привітання, сторінка
      // встигає підняти збереження й намалювати себе.
      void onReady(state.user)
      void enter(state.user)
      return
    }

    gate.hidden = false
    app.hidden = true
    message.textContent = MESSAGES[state.status]
    form.hidden = state.status !== 'guest'
    if (state.status === 'guest') applyMode()
  })

  /** Від входу до гри: спершу «Почати гру», і лише потім сама сторінка. */
  async function enter(user: AccountUser): Promise<void> {
    if (needsStartScreen()) await showStartScreen(user, gate)
    gate.hidden = true
    app.hidden = false
  }

  switchButton.addEventListener('click', () => {
    mode = mode === 'login' ? 'register' : 'login'
    applyMode()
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
    } catch (error) {
      showError(error instanceof Error ? error.message : String(error))
    } finally {
      setBusy(false)
    }
  }
}
