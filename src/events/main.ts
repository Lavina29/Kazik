/* Точка входу вкладки івентів.

   Поки що це заготовка: сторінка лише вимагає входу й показує порожнє
   меню. Коли з'являться самі івенти, їх список і вибір режиму стануть
   сюди — дані окремим файлом, малювання окремим, як і на решті сторінок. */

import { createAccount } from '../account/index.js'
import { createAccountBar } from '../account/ui/accountBar.js'
import { requireSignIn } from '../account/ui/authGate.js'

const account = createAccount()

createAccountBar(account)
requireSignIn(account, () => {
  // Сюди стане меню івентів.
})
