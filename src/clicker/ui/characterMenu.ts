/* Меню поні над кнопкою-клікером. Вибір тепер не косметичний: від нього
   залежать класова гілка древа, персональні пасивки й ульта
   (див. PonyClicker.setCharacter та src/ponies/power.ts). */

import { DEFAULT_CHARACTER } from '../config.js'
import { roster } from '../../ponies/roster.js'
import { Pony } from '../../ponies/pony.js'
import type { PonyClicker } from '../game/PonyClicker.js'
import { buildCollection } from '../../history/collection.js'
import { createWebStore } from '../../history/webStore.js'
import { el } from '../../shared/dom.js'

export interface CharacterOption {
  name: string
  /** скільки разів вибита на банері; 0 — ще не вибита */
  count: number
  /** сама поні; null — безкласова Поняшка за замовчуванням */
  pony: Pony | null
}

export interface CharacterMenu {
  close(): void
}

/** Поняшка за замовчуванням + усі поні, яких знає програма. */
export function characterOptions(): CharacterOption[] {
  const collection = buildCollection(createWebStore().load(), roster)
  return [
    { name: DEFAULT_CHARACTER, count: 0, pony: null },
    ...collection.map(entry => ({
      name: entry.name,
      count: entry.count,
      pony: Pony.findByName(entry.name) ?? null,
    })),
  ]
}

export function createCharacterMenu(game: PonyClicker, afterChange: () => void): CharacterMenu {
  const toggle = el<HTMLButtonElement>('characterToggle')
  const menu = el<HTMLUListElement>('characterMenu')

  const close = (): void => {
    menu.hidden = true
    toggle.setAttribute('aria-expanded', 'false')
  }

  const open = (): void => {
    menu.replaceChildren(...characterOptions().map(option => renderOption(option, game.characterName, name => {
      game.setCharacter(name)
      close()
      afterChange() // підпис, древо й ульту оновить render()
    })))
    menu.hidden = false
    toggle.setAttribute('aria-expanded', 'true')
  }

  toggle.addEventListener('click', event => {
    event.stopPropagation()
    if (menu.hidden) open()
    else close()
  })

  // Клік поза меню або Escape — закрити.
  document.addEventListener('click', event => {
    if (!menu.hidden && !menu.contains(event.target as Node)) close()
  })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') close()
  })

  return { close }
}

function renderOption(option: CharacterOption, current: string, onPick: (name: string) => void): HTMLLIElement {
  const item = document.createElement('li')
  if (option.count === 0 && option.name !== DEFAULT_CHARACTER) item.className = 'is-missing'

  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('role', 'option')
  button.setAttribute('aria-selected', String(option.name === current))
  if (option.pony) button.title = option.pony.kindName + ' · ульта «' + option.pony.skills.ultimate.name + '»'

  const name = document.createElement('span')
  name.textContent = option.pony ? option.pony.icon + ' ' + option.name : option.name

  const count = document.createElement('span')
  count.className = 'char-count'
  count.textContent = option.name === DEFAULT_CHARACTER ? '' : option.count > 0 ? option.count + '×' : 'не вибита'

  button.append(name, count)
  button.addEventListener('click', () => onPick(option.name))
  item.appendChild(button)
  return item
}
