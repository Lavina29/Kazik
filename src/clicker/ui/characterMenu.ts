/* Меню поні над кнопкою-клікером. Вибір тепер не косметичний: від нього
   залежать класова гілка древа, персональні пасивки й ульта
   (див. PonyClicker.setCharacter та src/ponies/power.ts). */

import { roster, STARTER_PONY_ID } from '../../ponies/roster.js'
import { Pony } from '../../ponies/pony.js'
import type { PonyClicker } from '../game/PonyClicker.js'
import { ownedCollection } from '../../history/collection.js'
import { findLocation } from '../../locations/data/locations.js'
import { createWebStore } from '../../history/webStore.js'
import { el } from '../../shared/dom.js'

export interface CharacterOption {
  /** постійний id поні */
  id: string
  name: string
  /** скільки разів вибита на банері; 0 — стартова поні, її подарували */
  count: number
  /** сама поні; null — хіба що збереження з невідомим id */
  pony: Pony | null
  /** назва локації, де поні стоїть на полі; null — не стоїть. Такою грати не можна */
  placedAt?: string | null
}

export interface CharacterMenu {
  close(): void
}

/**
 * Тільки свої поні: стартова плюс вибиті з банера. Чужих у меню немає —
 * кого ще не вибито, того видно в колекції на банері, а не тут.
 */
export function characterOptions(): CharacterOption[] {
  return ownedCollection(createWebStore().load(), roster).map(entry => ({
    id: entry.id,
    name: entry.name,
    count: entry.count,
    pony: Pony.findById(entry.id) ?? null,
  }))
}

export function createCharacterMenu(game: PonyClicker, afterChange: () => void): CharacterMenu {
  const toggle = el<HTMLButtonElement>('characterToggle')
  const menu = el<HTMLUListElement>('characterMenu')

  const close = (): void => {
    menu.hidden = true
    toggle.setAttribute('aria-expanded', 'false')
  }

  const open = (): void => {
    const options = characterOptions().map(option => {
      const locationId = option.pony ? game.placedLocation(option.id) : null
      return { ...option, placedAt: locationId ? findLocation(locationId)?.name ?? locationId : null }
    })
    menu.replaceChildren(...options.map(option => renderOption(option, game.characterId, id => {
      game.setCharacter(id)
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

function renderOption(option: CharacterOption, current: string, onPick: (id: string) => void): HTMLLIElement {
  const item = document.createElement('li')
  // Сіра — лише та, що стоїть на полі: решта в меню і так своя.
  if (option.placedAt) item.className = 'is-missing'

  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('role', 'option')
  button.setAttribute('aria-selected', String(option.id === current))
  // Поні, що стоїть на полі локації, в ульті не працює — спершу зніміть її з поля.
  if (option.placedAt) button.disabled = true
  if (option.pony) button.title = option.pony.kindName + ' · ульта «' + option.pony.skills.ultimate.name + '»'

  const name = document.createElement('span')
  name.textContent = option.pony ? option.pony.icon + ' ' + option.name : option.name

  const count = document.createElement('span')
  count.className = 'char-count'
  count.textContent = option.placedAt
    ? 'на полі: ' + option.placedAt
    : option.count > 0 ? option.count + '×'
    : option.id === STARTER_PONY_ID ? 'подарунок' : ''

  button.append(name, count)
  button.addEventListener('click', () => onPick(option.id))
  item.appendChild(button)
  return item
}
