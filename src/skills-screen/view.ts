/* Показ сторінки навичок: гаманець, матеріали, заголовок і картки древа.
   Нічого не вирішує — лише показує те, що каже PonyClicker. */

import type { PonyClicker } from '../clicker/game/PonyClicker.js'
import { findMaterial, materialCatalog, materialFor } from '../materials/catalog.js'
import type { Material } from '../materials/types.js'
import type { Pony } from '../ponies/pony.js'
import { activeBranches } from '../ponies/power.js'
import { classBranches, type SkillNode } from '../ponies/trees.js'
import { el } from '../shared/dom.js'
import { formatNumber } from '../shared/format.js'
import type { SkillCards } from './tree.js'

export function createSkillsView(game: PonyClicker, skills: SkillCards): () => void {
  const labels = {
    bits: el('bitsPurseLabel'),
    sparks: el('sparksLabel'),
    character: el('characterName'),
    characterKind: el('characterKind'),
    skillHint: el('skillPonyHint'),
    personalTitle: el('personalBranchTitle'),
    personalHint: el('personalBranchHint'),
  }

  const chips = buildMaterialChips(el('materialsList'))
  const nodeName = new Map(skills.all.map(node => [node.id, node.name]))
  const personalIds = new Set(Object.values(skills.personalNodes).flat().map(node => node.id))

  function renderWallet(own: Material | null): void {
    labels.bits.textContent = formatNumber(game.bitsPurse)
    labels.sparks.textContent = formatNumber(game.sparksOfFriendship)

    for (const material of materialCatalog) {
      const chip = chips[material.id]
      chip.count.textContent = formatNumber(game.materialBalance(material.id))
      // Матеріал обраної поні підсвічуємо: саме його зараз витрачають.
      chip.root.classList.toggle('is-own', own?.id === material.id)
    }
  }

  function renderHeader(pony: Pony | null, own: Material | null): void {
    labels.character.textContent = pony ? pony.icon + ' ' + pony.name : game.characterName
    labels.characterKind.textContent = pony ? pony.kindName : 'без класу'
    labels.skillHint.textContent = pony
      ? 'Зараз працюють: «Гармонія», гілка «' + classBranches[pony.kind].title + '» і власні навички поні ' + pony.name + '.'
      : 'У Поняшки немає класу — працює лише «Гармонія». Обери поні, щоб увімкнути клас і ульту.'

    labels.personalTitle.textContent = pony ? 'Навички: ' + pony.name : 'Навички поні'
    labels.personalHint.textContent = pony && own
      ? 'Спершу ульта, далі пасивки. Качаються матеріалом «' + own.name + '» ' + own.icon +
        ' — він падає з банера на 3★.'
      : 'Обери поні, щоб відкрити її ульту й пасивки.'
  }

  function renderNodes(pony: Pony | null): void {
    const activeIds = new Set(activeBranches(pony).flatMap(branch => branch.nodes.map(node => node.id)))
    const mineIds = new Set((skills.personalNodes[game.characterName] ?? []).map(node => node.id))

    for (const node of skills.all) {
      const card = skills.nodes[node.id]
      // З персональних гілок показуємо лише гілку обраної поні.
      card.root.hidden = personalIds.has(node.id) && !mineIds.has(node.id)
      if (card.root.hidden) continue

      const level = game.skillLevel(node.id)
      card.title.textContent = node.maxLevel > 1
        ? node.name + ' (ур. ' + level + '/' + node.maxLevel + ')'
        : node.name
      card.button.textContent = buttonText(node, level)
      card.button.disabled = !game.canBuySkill(node)
      // Куплений вузол, що зараз мовчить (інший клас або інша поні).
      card.root.classList.toggle('is-idle', level > 0 && !activeIds.has(node.id))
      card.root.classList.toggle('is-owned', level > 0 && activeIds.has(node.id))
    }
  }

  function buttonText(node: SkillNode, level: number): string {
    if (game.isSkillMaxed(node)) return node.maxLevel > 1 ? 'Максимум ✓' : 'Відкрито ✓'
    if (!game.isSkillUnlocked(node)) {
      const missing = node.requires.filter(id => game.skillLevel(id) === 0).map(id => nodeName.get(id) ?? id)
      return 'Спершу: ' + missing.join(' + ')
    }
    return (level > 0 ? 'Прокачати: ' : 'Відкрити: ') + priceText(node, game.skillCost(node))
  }

  return function render(): void {
    const pony = game.pony
    const own = pony ? materialFor(pony.kind, pony.rarity) : null
    renderWallet(own)
    renderHeader(pony, own)
    renderNodes(pony)
  }
}

/** Ціна вузла зі значком потрібної валюти чи матеріалу. */
function priceText(node: SkillNode, amount: number): string {
  if (node.cost.currency === 'material') {
    const material = node.cost.materialId ? findMaterial(node.cost.materialId) : undefined
    return formatNumber(amount) + ' ' + (material?.icon ?? '✦')
  }
  return formatNumber(amount) + ' ' + (node.cost.currency === 'sparks' ? '✨' : '🪙')
}

interface MaterialChip {
  root: HTMLElement
  count: HTMLElement
}

/** Шість плиток матеріалів — створюються раз, оновлюються числами. */
function buildMaterialChips(list: HTMLElement): Record<string, MaterialChip> {
  const chips: Record<string, MaterialChip> = {}

  for (const material of materialCatalog) {
    const item = document.createElement('li')
    item.className = 'material'
    item.title = material.name + ' — для ' + material.rarity + '★ поні класу «' + material.kind + '»'

    const icon = document.createElement('span')
    icon.className = 'material-icon'
    icon.textContent = material.icon

    const name = document.createElement('span')
    name.className = 'material-name'
    name.textContent = material.name

    const count = document.createElement('b')
    count.textContent = '0'

    item.append(icon, name, count)
    list.appendChild(item)
    chips[material.id] = { root: item, count }
  }
  return chips
}
