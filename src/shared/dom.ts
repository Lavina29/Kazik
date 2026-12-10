/* Дрібні помічники для роботи зі сторінкою. Спільні для всіх сторінок. */

/** Елемент за id. Кидає помилку одразу, якщо в розмітці його немає. */
export function el<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw new Error('Не знайдено елемент #' + id)
  return node as T
}

/** Вкладений елемент за селектором. */
export function child<T extends HTMLElement = HTMLElement>(parent: HTMLElement, selector: string): T {
  const node = parent.querySelector<T>(selector)
  if (!node) throw new Error('Не знайдено «' + selector + '» усередині елемента')
  return node
}

/** Маленька картинка замість значка — щоб стояла в рядку поруч із текстом. */
export function iconImage(src: string, alt = ''): HTMLImageElement {
  const image = document.createElement('img')
  image.className = 'icon-stone'
  image.src = src
  image.alt = alt
  return image
}
