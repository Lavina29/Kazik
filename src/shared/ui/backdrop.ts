/* Малюнок на весь екран позаду сторінки.

   Саме <img id="pageShot">, а не фон у CSS: відносний шлях резолвиться від
   сторінки (у CSS-змінній браузер рахував би його від таблиці стилів), а збій
   завантаження видно в консолі, а не як просто темний екран. */

/**
 * Поставити малюнок на фон сторінки.
 * @param src шлях від кореня сайту, напр. img/locations/ponyville.jpg
 */
export function paintBackdrop(src: string): void {
  const shot = document.getElementById('pageShot')
  if (!(shot instanceof HTMLImageElement)) return // сторінка без фону — нічого робити
  if (shot.src.endsWith(src)) return // той самий малюнок уже стоїть

  shot.onerror = () => console.warn('Не завантажився малюнок фону:', src)
  shot.src = src
}
