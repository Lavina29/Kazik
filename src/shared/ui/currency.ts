/* Значки валют — картинками, а не емодзі.

   Емодзі в кожного пристрою свої: у когось монетка срібна, у когось
   Іскра фіолетова. Тому в рядок з ціною йде наш власний малюнок, а там,
   де картинку вставити нікуди (атрибут title), валюта зветься словом. */

import type { Currency } from '../currency.js'

interface CurrencyLook {
  /** шлях від сторінки, а не від стилів: картинку вставляє саме розмітка */
  src: string
  /** що прочитає зчитувач екрана замість малюнка */
  alt: string
  /** та сама валюта словами — у родовому відмінку, для підказок */
  word: string
  /** Іскра вузька й висока, монетка широка — висоту задаємо кожній свою */
  className: string
}

const LOOK: Record<Currency, CurrencyLook> = {
  bits: { src: 'img/ui/coin.png', alt: 'бітси', word: 'бітсів', className: 'icon icon-coin' },
  sparks: { src: 'img/ui/spark.png', alt: 'Іскри Дружби', word: 'Іскор', className: 'icon icon-spark' },
}

/** Малюнок валюти — його можна покласти в рядок поруч із числом. */
export function currencyIcon(currency: Currency): HTMLImageElement {
  const look = LOOK[currency]
  const image = document.createElement('img')
  image.className = look.className
  image.src = look.src
  image.alt = look.alt
  return image
}

/** Назва валюти словами: «Бракує 120 бітсів». */
export function currencyWord(currency: Currency): string {
  return LOOK[currency].word
}

/** Напис «текст + значок»: textContent картинку не вміщає, тому replaceChildren. */
export function setPriceLabel(node: HTMLElement, text: string, currency: Currency): void {
  node.replaceChildren(text + ' ', currencyIcon(currency))
}
