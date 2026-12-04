/* Хід часу: пасивний дохід і автозбереження.
   Нарахування — цілими секундами, щоб довга пауза у вкладці не ламала баланс. */

import { AUTOSAVE_MS, MAX_CATCHUP_SECONDS, TICK_MS } from '../config.js'
import type { PonyClicker } from './PonyClicker.js'

/**
 * Пасивний дохід: цілі бітси, рівно раз на кожну повну секунду.
 * onTick викликається щотіку — хай навіть секунда ще не минула (щоб
 * оновлювався таймер бусту).
 */
export function startPassiveIncome(game: PonyClicker, onTick: () => void): void {
  let lastPassiveTime = Date.now()

  setInterval(() => {
    const now = Date.now()
    const elapsedSeconds = Math.floor((now - lastPassiveTime) / 1000)
    if (elapsedSeconds > 0) {
      const secondsToGrant = Math.min(elapsedSeconds, MAX_CATCHUP_SECONDS) // запобіжник після довгого простою вкладки
      lastPassiveTime += elapsedSeconds * 1000
      for (let i = 0; i < secondsToGrant; i++) {
        game.passiveSecond(lastPassiveTime - 1000 * (secondsToGrant - 1 - i))
      }
    }
    onTick()
  }, TICK_MS)
}

/** Зберігає стан час від часу, навіть якщо гравець нічого не натискає. */
export function startAutosave(game: PonyClicker): void {
  setInterval(() => game.notifyStateChange(), AUTOSAVE_MS)
}
