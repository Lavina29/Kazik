/* Одна картка магазину: заголовок, опис і кнопка купівлі. */

import { child } from '../../shared/dom.js'

export interface Card {
  root: HTMLElement
  title: HTMLElement
  button: HTMLButtonElement
}

/**
 * @param extraClass — додатковий клас картки ('sparks' | 'boost' | 'blast' | '')
 * @param onBuy      — натискання кнопки
 */
export function createCard(extraClass: string, descText: string, onBuy: () => void): Card {
  const root = document.createElement('div')
  root.className = ('upgrade ' + extraClass).trim()
  root.innerHTML = '<h3></h3><p></p><button type="button"></button>'

  const title = child(root, 'h3')
  const description = child(root, 'p')
  const button = child<HTMLButtonElement>(root, 'button')

  description.textContent = descText
  button.addEventListener('click', onBuy)

  return { root, title, button }
}
