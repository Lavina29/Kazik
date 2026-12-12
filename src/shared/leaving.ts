/* «Сторінку зараз закриють» — єдине місце, де це визначається.

   Одного pagehide мало: на телефоні вкладку часто просто ховають, і
   браузер заморожує сторінку, так і не давши їй попрощатися. Тому
   слухаємо ще й visibilitychange — він приходить раніше, поки запити
   ще встигають піти. Обробник має бути ідемпотентним: його покличуть
   стільки разів, скільки гравець перемикатиметься між вкладками. */

export function onPageLeave(handler: () => void): void {
  if (typeof window === 'undefined') return

  window.addEventListener('pagehide', handler)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') handler()
  })
}
