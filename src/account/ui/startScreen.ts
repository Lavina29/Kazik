/* Проміжне вікно між входом і грою: «Почати гру».

   Потрібне, щоб після реєстрації гравця зустрічала сама гра, а не одразу
   купа кнопок. Заразом це перший клік по сторінці — саме він дозволяє
   браузеру увімкнути звук (див. shared/ui/sound.ts).

   Показується раз на вкладку: переходи по сторінках гри не мають щоразу
   питати, чи ми справді хочемо грати. */

import { hasLocalSave } from '../../shared/localData.js'
import type { AccountUser } from '../types.js'

/** Позначка живе у sessionStorage: нова вкладка — нове привітання. */
const ENTERED_KEY = 'kazikEntered'

/** Чи треба показувати вікно цього разу. */
export function needsStartScreen(): boolean {
  try {
    return sessionStorage.getItem(ENTERED_KEY) !== '1'
  } catch {
    // приватний режим: краще показати зайвий раз, ніж упасти
    return true
  }
}

/**
 * Забути, що гравець уже заходив. Кличеться на виході: наступний, хто
 * увійде в цій же вкладці, має побачити привітання зі своїм іменем.
 */
export function forgetStartScreen(): void {
  try {
    sessionStorage.removeItem(ENTERED_KEY)
  } catch {
    // приватний режим — там і запам'ятовувати не було чого
  }
}

/**
 * Показати вікно й дочекатися кліку по кнопці.
 * @param gate екран входу — вікно стає всередині нього, поверх картки
 */
export function showStartScreen(user: AccountUser, gate: HTMLElement): Promise<void> {
  const card = gate.querySelector<HTMLElement>('.auth-card')
  if (card) card.hidden = true

  const box = document.createElement('div')
  box.className = 'parchment start-card'

  const hello = document.createElement('p')
  hello.className = 'start-hi'
  hello.textContent = 'Вітаємо, ' + user.name

  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'start-button'
  // Є збереження — отже, гра не починається, а продовжується.
  button.textContent = hasLocalSave() ? 'Продовжити гру' : 'Почати гру'

  const note = document.createElement('p')
  note.className = 'start-note'
  note.textContent = 'Прогрес зберігається в акаунті — на будь-якому пристрої він той самий.'

  box.append(hello, button, note)
  gate.appendChild(box)
  button.focus()

  return new Promise<void>(resolve => {
    button.addEventListener('click', () => {
      try {
        sessionStorage.setItem(ENTERED_KEY, '1')
      } catch {
        // приватний режим — просто спитаємо ще раз наступного разу
      }
      box.remove()
      if (card) card.hidden = false
      resolve()
    }, { once: true })
  })
}
