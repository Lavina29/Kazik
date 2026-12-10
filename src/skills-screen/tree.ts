/* Древо навичок на сторінці: картки створюються один раз, тексти на них
   оновлює render.ts. Персональні гілки будуємо всім поні одразу й ховаємо
   всі, крім обраної, — так не доводиться перебудовувати розмітку. */

import { roster } from '../ponies/roster.js'
import { classBranches, harmonyBranch, personalBranch, type SkillBranch, type SkillNode } from '../ponies/trees.js'
import type { PonyClicker } from '../clicker/game/PonyClicker.js'
import { el } from '../shared/dom.js'
import { createCard, type Card } from '../shared/card.js'
import { describeNode } from './text.js'

export interface SkillCards {
  /** картка кожного вузла древа за його id */
  nodes: Record<string, Card>
  /** вузли персональної гілки кожної поні за її id — щоб показувати лише обрану */
  personalNodes: Record<string, SkillNode[]>
  /** усі вузли одним списком — render.ts обходить саме його */
  all: SkillNode[]
}

export function buildSkillTree(game: PonyClicker, afterBuy: () => void): SkillCards {
  const cards: SkillCards = { nodes: {}, personalNodes: {}, all: [] }

  addBranch(cards, harmonyBranch, el('harmonyBranchList'), game, afterBuy)
  addBranch(cards, classBranches.earth, el('earthBranchList'), game, afterBuy)
  addBranch(cards, classBranches.pegasus, el('pegasusBranchList'), game, afterBuy)
  addBranch(cards, classBranches.unicorn, el('unicornBranchList'), game, afterBuy)

  const personalList = el('personalBranchList')
  for (const pony of roster) {
    const branch = personalBranch(pony)
    cards.personalNodes[pony.id] = branch.nodes
    addBranch(cards, branch, personalList, game, afterBuy)
  }

  return cards
}

function addBranch(
  cards: SkillCards,
  branch: SkillBranch,
  list: HTMLElement,
  game: PonyClicker,
  afterBuy: () => void,
): void {
  for (const node of branch.nodes) {
    const card = createCard(cardClass(node), describeNode(node), () => {
      game.buySkill(node.id)
      afterBuy()
    })
    list.appendChild(card.root)
    cards.nodes[node.id] = card
    cards.all.push(node)
  }
}

const cardClass = (node: SkillNode): string =>
  ['skill', node.ultimate ? 'ult' : '', node.cost.currency === 'sparks' ? 'sparks' : ''].filter(Boolean).join(' ')
