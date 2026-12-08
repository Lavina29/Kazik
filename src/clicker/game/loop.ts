/* Хід часу: пасивний дохід і автозбереження.
   Нарахування — цілими секундами, щоб довга пауза у вкладці не ламала баланс. */

import { AUTOSAVE_MS, MAX_CATCHUP_SECONDS, TICK_MS } from '../config.js'
import type { PonyClicker } from './PonyClicker.js'

/**
 * Пасивний дохід: цілі бітси, рівно раз на кожну повну секунду.
 *
 * onTick викликається щотіку — хай навіть секунда ще не минула (щоб
 * оновлювався таймер бусту). onGain — лише коли щось намайнулося, і рівно
 * раз на тік: за довгу паузу у вкладці прилетить одне число за всі секунди,
 * а не сотня окремих.
 *
 * Повертає функцію, яка зупиняє хід часу (потрібно тестам).
 */
export function startPassiveIncome(
  game: PonyClicker,
  onTick: () => void,
  onGain?: (amount: number, seconds: number) => void,
): () => void {
  let lastPassiveTime = Date.now()

  const timer = setInterval(() => {
    const now = Date.now()
    const elapsedSeconds = Math.floor((now - lastPassiveTime) / 1000)
    if (elapsedSeconds > 0) {
      const secondsToGrant = Math.min(elapsedSeconds, MAX_CATCHUP_SECONDS) // запобіжник після довгого простою вкладки
      lastPassiveTime += elapsedSeconds * 1000

      let gained = 0
      for (let i = 0; i < secondsToGrant; i++) {
        gained += game.passiveSecond(lastPassiveTime - 1000 * (secondsToGrant - 1 - i))
      }
      if (gained > 0) onGain?.(gained, secondsToGrant)
    }
    onTick()
  }, TICK_MS)

  return () => clearInterval(timer)
}

/** Зберігає стан час від часу, навіть якщо гравець нічого не натискає. */
export function startAutosave(game: PonyClicker): () => void {
  const timer = setInterval(() => game.notifyStateChange(), AUTOSAVE_MS)
  return () => clearInterval(timer)
}
