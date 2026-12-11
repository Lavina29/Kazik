/* Показ сторінки навичок: гаманець, матеріали, заголовок і картки древа.
   Нічого не вирішує — лише показує те, що каже PonyClicker. */

import type { PonyClicker } from '../clicker/game/PonyClicker.js'
import { findMaterial, materialCatalog, materialFor, stoneUrl } from '../materials/catalog.js'
import type { Material } from '../materials/types.js'
import { ponyNameOf, type Pony } from '../ponies/pony.js'
import { activeBranches } from '../ponies/power.js'
import { classBranches, type SkillNode } from '../ponies/trees.js'
import { el, iconImage } from '../shared/dom.js'
import { formatNumber } from '../shared/format.js'
import { currencyIcon, currencyWord } from '../shared/ui/currency.js'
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
    labels.character.textContent = pony ? pony.name : ponyNameOf(game.characterId)
    labels.characterKind.textContent = pony ? pony.kindName : 'без класу'
    labels.skillHint.textContent = pony
      ? 'Зараз працюють: «Гармонія», гілка «' + classBranches[pony.kind].title + '» і власні навички поні ' + pony.name + '.'
      : 'Цієї поні більше немає в грі — працює лише «Гармонія». Обери іншу в меню над клікером.'

    labels.personalTitle.textContent = pony ? 'Навички: ' + pony.name : 'Навички поні'
    if (pony && own) {
      labels.personalHint.replaceChildren(
        'Спершу ульта, далі пасивки. Качаються матеріалом «' + own.name + '» ',
        iconImage(stoneUrl(own), own.name),
        ' — він падає з банера на 3★.',
      )
    } else {
      labels.personalHint.textContent = 'Обери поні, щоб відкрити її ульту й пасивки.'
    }
  }

  function renderNodes(pony: Pony | null): void {
    const activeIds = new Set(activeBranches(pony).flatMap(branch => branch.nodes.map(node => node.id)))
    const mineIds = new Set((skills.personalNodes[game.characterId] ?? []).map(node => node.id))

    for (const node of skills.all) {
      const card = skills.nodes[node.id]
      // З персональних гілок показуємо лише гілку обраної поні.
      card.root.hidden = personalIds.has(node.id) && !mineIds.has(node.id)
      if (card.root.hidden) continue

      const level = game.skillLevel(node.id)
      card.title.textContent = node.maxLevel > 1
        ? node.name + ' (ур. ' + level + '/' + node.maxLevel + ')'
        : node.name
      showButton(card.button, node, level)
      // Куплений вузол, що зараз мовчить (інший клас або інша поні).
      card.root.classList.toggle('is-idle', level > 0 && !activeIds.has(node.id))
      card.root.classList.toggle('is-owned', level > 0 && activeIds.has(node.id))
    }
  }

  /**
   * Кнопка завжди каже, чому вона неактивна: куплено, ще закрито чи
   * просто не вистачає валюти. Сіра кнопка без пояснення — найгірше, що
   * може бути: саме через це здавалося, ніби древо зламане.
   */
  function showButton(button: HTMLButtonElement, node: SkillNode, level: number): void {
    const cost = game.skillCost(node)
    const short = cost - game.skillBalance(node)
    const poor = !game.isSkillMaxed(node) && game.isSkillUnlocked(node) && short > 0

    button.disabled = !game.canBuySkill(node)
    button.classList.toggle('is-poor', poor)
    button.title = ''

    if (game.isSkillMaxed(node)) {
      button.textContent = node.maxLevel > 1 ? 'Максимум' : 'Відкрито'
      return
    }
    if (!game.isSkillUnlocked(node)) {
      const missing = node.requires.filter(id => game.skillLevel(id) === 0).map(id => nodeName.get(id) ?? id)
      button.textContent = 'Спершу: ' + missing.join(' + ')
      return
    }
    if (poor) {
      button.replaceChildren('Бракує ' + formatNumber(short) + ' ', iconOf(node))
      button.title = 'Ціна: ' + formatNumber(cost) + ' ' + nameOf(node) +
        ', у вас ' + formatNumber(game.skillBalance(node))
      return
    }
    button.replaceChildren((level > 0 ? 'Прокачати: ' : 'Відкрити: ') + formatNumber(cost) + ' ', iconOf(node))
  }

  return function render(): void {
    const pony = game.pony
    const own = pony ? materialFor(pony.kind, pony.rarity) : null
    renderWallet(own)
    renderHeader(pony, own)
    renderNodes(pony)
  }
}

const materialOf = (node: SkillNode): Material | undefined =>
  node.cost.materialId ? findMaterial(node.cost.materialId) : undefined

/** Значок валюти вузла: монетка, Іскра або камінець «свого» матеріалу поні. */
function iconOf(node: SkillNode): string | HTMLImageElement {
  if (node.cost.currency === 'material') {
    const material = materialOf(node)
    // Камінця без малюнка не буває, але якщо він не знайшовся — хоч щось.
    return material ? iconImage(stoneUrl(material), material.name) : '✦'
  }
  return currencyIcon(node.cost.currency)
}

/** Та сама валюта словами — у підказці картинки не буває. */
function nameOf(node: SkillNode): string {
  if (node.cost.currency === 'material') return materialOf(node)?.name ?? 'матеріалу'
  return currencyWord(node.cost.currency)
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

    const icon = iconImage(stoneUrl(material), material.name)
    icon.classList.add('material-icon')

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
