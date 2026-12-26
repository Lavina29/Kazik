/* Показ сторінки навичок. Нічого не вирішує — лише показує те, що каже
   PonyClicker, і вибирає, що з древа взагалі показувати.

   Головне правило сторінки: видно тільки те, що працює за обрану поні.
   Чужі класові гілки й чужі персональні не ховаються «сірим» — їх просто
   немає на екрані. Куплене в них нікуди не зникло: обереш ту поні —
   побачиш знову. */

import { ULT_COOLDOWN_SEC, ULT_POWER_MULTIPLIER } from '../clicker/config.js'
import type { PonyClicker } from '../clicker/game/PonyClicker.js'
import { materialCatalog, materialFor, stoneUrl } from '../materials/catalog.js'
import type { Material } from '../materials/types.js'
import { ponyArtUrl } from '../ponies/art.js'
import { ponyNameOf, type Pony } from '../ponies/pony.js'
import { permanentBonuses } from '../ponies/power.js'
import type { SkillBranch, SkillNode } from '../ponies/trees.js'
import { el, iconImage } from '../shared/dom.js'
import { formatDuration, formatNumber } from '../shared/format.js'
import { nodeCurrencyWord, nodeIcon } from './icons.js'
import { bonusLines, describeNode } from './text.js'
import { buildSkillTree, type BranchColumn } from './tree.js'

export interface SkillsView {
  render(): void
}

export function createSkillsView(game: PonyClicker): SkillsView {
  const labels = {
    bits: el('bitsPurseLabel'),
    sparks: el('sparksLabel'),
    art: el<HTMLImageElement>('ponyArt'),
    character: el('characterName'),
    characterKind: el('characterKind'),
    hint: el('skillPonyHint'),
    own: el('ownMaterial'),
    nodeBranch: el('nodeBranch'),
    nodeName: el('nodeName'),
    nodeDesc: el('nodeDesc'),
    nodeBuy: el<HTMLButtonElement>('nodeBuy'),
    buffList: el('buffList'),
    buffUlt: el('buffUlt'),
    progress: el('skillProgress'),
  }

  // Вузол вибирають кліком по древу, а купують кнопкою в картці нагорі.
  let selected = ''
  const tree = buildSkillTree(id => {
    selected = id
    render()
  })

  const chips = buildMaterialChips(el('materialsList'))
  const nameOfNode = new Map(tree.all.map(node => [node.id, node.name]))
  const branchOfNode = new Map<string, SkillBranch>(
    tree.columns.flatMap(column => column.branch.nodes.map(node => [node.id, column.branch] as const)),
  )

  labels.nodeBuy.addEventListener('click', () => {
    if (selected && game.buySkill(selected)) render()
  })

  // Малюнка поні може не бути — тоді просто порожнє місце, а не «зламана картинка».
  labels.art.addEventListener('error', () => { labels.art.hidden = true })

  /** Гілки, що стосуються обраної поні. Решти на сторінці немає. */
  function columnsFor(pony: Pony | null): BranchColumn[] {
    if (!pony) return [tree.harmony]
    const own = tree.personal[pony.id]
    return own ? [tree.harmony, tree.classes[pony.kind], own] : [tree.harmony, tree.classes[pony.kind]]
  }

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

  function renderCrown(pony: Pony | null, own: Material | null): void {
    labels.character.textContent = pony ? pony.name : ponyNameOf(game.characterId)
    labels.characterKind.textContent = pony ? pony.kindName : 'без класу'

    labels.art.hidden = !pony
    if (pony) labels.art.src = ponyArtUrl(pony.id)

    labels.hint.textContent = pony
      ? 'Видно лише те, що працює за цю поні: «Гармонія», гілка «' +
        tree.classes[pony.kind].branch.title + '» і власні навички.'
      : 'Цієї поні більше немає в грі — лишилась сама «Гармонія». Обери іншу зі списку.'

    if (pony && own) {
      labels.own.replaceChildren(
        'Ульту й пасивки качає ',
        iconImage(stoneUrl(own), own.name),
        ' «' + own.name + '» — у тебе ' + formatNumber(game.materialBalance(own.id)) + '.',
      )
    } else {
      labels.own.textContent = ''
    }
  }

  function renderNodes(): void {
    for (const node of tree.all) {
      const view = tree.views[node.id]
      const level = game.skillLevel(node.id)

      view.level.textContent = level + '/' + node.maxLevel
      view.root.title = node.name
      view.root.classList.toggle('is-owned', level > 0)
      view.root.classList.toggle('is-max', game.isSkillMaxed(node))
      view.root.classList.toggle('is-locked', !game.isSkillUnlocked(node))
      view.root.classList.toggle('is-ready', game.canBuySkill(node))
      view.root.classList.toggle('is-selected', node.id === selected)
      view.root.setAttribute('aria-pressed', String(node.id === selected))
    }
  }

  /** Картка обраного вузла: чия це гілка, що дає і скільки коштує. */
  function renderCard(node: SkillNode | null): void {
    if (!node) {
      labels.nodeBranch.textContent = ''
      labels.nodeName.textContent = '—'
      labels.nodeDesc.textContent = 'Обери вузол на древі.'
      labels.nodeBuy.disabled = true
      labels.nodeBuy.textContent = '—'
      return
    }

    const level = game.skillLevel(node.id)
    labels.nodeBranch.textContent = branchOfNode.get(node.id)?.note ?? ''
    labels.nodeName.textContent = node.maxLevel > 1
      ? node.name + ' (ур. ' + level + '/' + node.maxLevel + ')'
      : node.name
    labels.nodeDesc.textContent = describeNode(node)
    showBuyButton(node, level)
  }

  /**
   * Кнопка завжди каже, чому вона неактивна: куплено, ще закрито чи
   * просто не вистачає валюти. Сіра кнопка без пояснення — найгірше, що
   * може бути: саме через це здавалося, ніби древо зламане.
   */
  function showBuyButton(node: SkillNode, level: number): void {
    const button = labels.nodeBuy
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
      const missing = node.requires.filter(id => game.skillLevel(id) === 0).map(id => nameOfNode.get(id) ?? id)
      button.textContent = 'Спершу: ' + missing.join(' + ')
      return
    }
    if (poor) {
      button.replaceChildren('Бракує ' + formatNumber(short) + ' ', ...priceIcon(node))
      button.title = 'Ціна: ' + formatNumber(cost) + ' ' + nodeCurrencyWord(node) +
        ', у вас ' + formatNumber(game.skillBalance(node))
      return
    }
    button.replaceChildren((level > 0 ? 'Прокачати: ' : 'Відкрити: ') + formatNumber(cost) + ' ', ...priceIcon(node))
  }

  /** Що саме дала прокачка — у шухляду, щоб не захаращувати древо. */
  function renderBuffs(pony: Pony | null): void {
    const lines = bonusLines(permanentBonuses(game.skillLevels, pony))
    labels.buffList.replaceChildren(...(lines.length ? lines : ['Поки нічого: відкрий перший вузол древа.'])
      .map(line => {
        const item = document.createElement('li')
        item.textContent = line
        if (!lines.length) item.className = 'is-empty'
        return item
      }))

    const ult = game.ultimate
    if (!ult) {
      labels.buffUlt.textContent = 'Ульта з’являється разом із поні.'
    } else if (game.isUltimateUnlocked) {
      labels.buffUlt.textContent = '«' + ult.name + '» — діє ' + formatDuration(game.ultDurationSec(ult)) +
        ', потрібно ' + ult.energyCost + ' енергії, далі ' + formatDuration(ULT_COOLDOWN_SEC) +
        ' перепочинку. Сила бонусів ×' + ULT_POWER_MULTIPLIER + '. Вмикається в клікері.'
    } else {
      labels.buffUlt.textContent = '«' + ult.name + '» ще закрита — це перший вузол у гілці поні.'
    }
  }

  /**
   * Скільки вузлів уже відкрито з тих, що взагалі є в цієї поні.
   * Гравці скаржилися, що прокачка здається нескінченною: тут видно межу.
   */
  function renderProgress(nodes: readonly SkillNode[]): void {
    const opened = nodes.filter(node => game.skillLevel(node.id) > 0).length
    const levels = nodes.reduce((sum, node) => sum + game.skillLevel(node.id), 0)
    const maxLevels = nodes.reduce((sum, node) => sum + node.maxLevel, 0)
    labels.progress.textContent =
      'Відкрито ' + opened + ' з ' + nodes.length + ' вузлів · ' +
      'рівнів ' + levels + ' з ' + maxLevels + ' — більше древо не дає.'
  }

  function render(): void {
    const pony = game.pony
    const own = pony ? materialFor(pony.kind, pony.rarity) : null

    const columns = columnsFor(pony)
    const shown = new Set(columns.map(column => column.branch.id))
    for (const column of tree.columns) column.root.hidden = !shown.has(column.branch.id)

    // Вузол з гілки, якої вже не видно, вибраним лишатися не може.
    const visible = columns.flatMap(column => column.branch.nodes)
    if (!visible.some(node => node.id === selected)) selected = firstPick(visible, game)

    renderProgress(visible)
    renderWallet(own)
    renderCrown(pony, own)
    renderNodes()
    renderCard(visible.find(node => node.id === selected) ?? null)
    renderBuffs(pony)
  }

  return { render }
}

/** Перший вузол, який має сенс відкривати: відкритий і ще не докачаний. */
function firstPick(nodes: readonly SkillNode[], game: PonyClicker): string {
  const next = nodes.find(node => game.isSkillUnlocked(node) && !game.isSkillMaxed(node))
    ?? nodes.find(node => !game.isSkillMaxed(node))
    ?? nodes[0]
  return next ? next.id : ''
}

/** Значок валюти для кнопки: масив, бо камінця без малюнка могло й не бути. */
const priceIcon = (node: SkillNode): HTMLImageElement[] => {
  const icon = nodeIcon(node)
  return icon ? [icon] : []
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
