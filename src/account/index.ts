/* Збирання модуля акаунтів для сторінки.

   Якщо projectId не заповнено або скрипт SDK не підключено — повертається
   служба зі станом 'unconfigured', і сторінка працює далі на локальному
   сховищі. Сторінці не треба нічого про це знати. */

import { createAccountApi } from './appwrite.js'
import { readConfig } from './config.js'
import { createBundle } from './sdk.js'
import { createAccountService, type AccountService } from './service.js'

export function createAccount(): AccountService {
  const config = readConfig()
  if (!config) return createAccountService(null)

  const bundle = createBundle(config)
  if (!bundle) {
    console.warn('Appwrite SDK не підключено: перевірте <script src="vendor/appwrite.js"> і npm run build:web')
    return createAccountService(null)
  }

  const service = createAccountService(createAccountApi(bundle))
  void service.refresh()
  return service
}

export type { AccountService } from './service.js'
export type { AccountState, AccountUser } from './types.js'
