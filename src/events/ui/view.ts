/* Показ вкладки івентів: усе, що пише в DOM. Нічого не вирішує —
   який режим вибрано, знає store.ts, а що режим змінює — describe.ts. */

import { el } from '../../shared/dom.js'
import { eventCatalog } from '../data/events.js'
import { describeEvent, describeSchedule, STATUS_LABEL } from '../describe.js'
import { eventStatus, isPlayable } from '../catalog.js'
import type { GameEvent } from '../types.js'

export interface EventsView {
  /** Перемалювати список, підсвітивши вибраний режим. */
  show(activeId: string): void
}

export function createEventsView(
  onPick: (event: GameEvent) => void,
  catalog: GameEvent[] = eventCatalog,
): EventsView {
  const list = el<HTMLUListElement>('eventList')
  const current = el('currentEvent')

  return {
    show(activeId) {
      const now = Date.now()
      list.replaceChildren(...catalog.map(event => renderCard(event, activeId, now, onPick)))

      const active = catalog.find(event => event.id === activeId)
      current.textContent = active
        ? 'Зараз грається: ' + active.emoji + ' ' + active.title
        : 'Режим не вибрано'
    },
  }
}

function renderCard(event: GameEvent, activeId: string, now: number, onPick: (event: GameEvent) => void): HTMLLIElement {
  const playable = isPlayable(event, now)
  const isActive = event.id === activeId

  const card = document.createElement('li')
  card.className = ['event-card', isActive ? 'is-active' : '', playable ? '' : 'is-locked']
    .filter(Boolean).join(' ')

  card.append(
    renderHead(event, now),
    text('p', 'event-tagline', event.tagline),
    renderRules(event),
    renderButton(event, isActive, playable, onPick),
  )
  return card
}

function renderHead(event: GameEvent, now: number): HTMLDivElement {
  const head = document.createElement('div')
  head.className = 'event-head'

  const emoji = text('span', 'event-emoji', event.emoji)
  emoji.setAttribute('aria-hidden', 'true')

  const status = eventStatus(event, now)
  const badge = text('span', 'event-badge is-' + status, STATUS_LABEL[status])
  badge.title = describeSchedule(event, now)

  head.append(emoji, text('h3', 'event-title', event.title), badge)
  return head
}

function renderRules(event: GameEvent): HTMLUListElement {
  const rules = document.createElement('ul')
  rules.className = 'event-rules'
  rules.append(...describeEvent(event).map(line => text('li', '', line)))
  return rules
}

function renderButton(
  event: GameEvent,
  isActive: boolean,
  playable: boolean,
  onPick: (event: GameEvent) => void,
): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'event-pick'
  button.disabled = isActive || !playable
  button.textContent = isActive ? 'Обраний режим ✓' : playable ? 'Грати в цьому режимі' : 'Поки недоступний'
  if (!button.disabled) button.addEventListener('click', () => onPick(event))
  return button
}

/** Дрібний помічник: елемент із класом і текстом. */
function text<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  content: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  node.textContent = content
  return node
}
