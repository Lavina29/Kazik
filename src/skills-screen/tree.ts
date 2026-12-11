/* Коріння древа на сторінці: колонка на гілку, у колонці — ряди вузлів,
   між рядами — лінії. Клік по вузлу нічого не купує, а лише вибирає його:
   що саме вузол дає і скільки коштує, показує картка нагорі (view.ts).
   Тому на самому древі лишаються кружечки й лінії — як у древі ХСР.

   Колонки будуються один раз, усі одразу: і три класові, і персональні
   всіх поні. Переключення поні лише ховає зайві — розмітка не
   перебудовується, і вузол не «стрибає» під курсором. */

import { roster } from '../ponies/roster.js'
import type { PonyKind } from '../ponies/pony.js'
import { classBranches, harmonyBranch, personalBranch, type SkillBranch, type SkillNode } from '../ponies/trees.js'
import { el } from '../shared/dom.js'
import { nodeIcon } from './icons.js'

/** Вузол на сторінці: кружечок і значок рівня на ньому. */
export interface NodeView {
  node: SkillNode
  root: HTMLButtonElement
  level: HTMLElement
}

/** Колонка однієї гілки. Ховається цілком, коли гілка не про цю поні. */
export interface BranchColumn {
  root: HTMLElement
  branch: SkillBranch
}

export interface SkillTree {
  views: Record<string, NodeView>
  harmony: BranchColumn
  classes: Record<PonyKind, BranchColumn>
  /** персональна гілка кожної поні за її постійним id */
  personal: Record<string, BranchColumn>
  /** усі колонки одним списком — щоб сховати все, крім потрібного */
  columns: BranchColumn[]
  /** усі вузли одним списком — render обходить саме його */
  all: SkillNode[]
}

/** Більше рядів в одну колонку не ставимо: сторінка не гумова. */
const MAX_ROWS = 6

export function buildSkillTree(onPick: (id: string) => void): SkillTree {
  const roots = el('roots')
  const views: Record<string, NodeView> = {}
  const columns: BranchColumn[] = []
  const all: SkillNode[] = []

  const add = (branch: SkillBranch): BranchColumn => {
    const column = buildColumn(branch, views, onPick)
    roots.appendChild(column.root)
    columns.push(column)
    all.push(...branch.nodes)
    return column
  }

  const harmony = add(harmonyBranch)
  const classes = {
    earth: add(classBranches.earth),
    pegasus: add(classBranches.pegasus),
    unicorn: add(classBranches.unicorn),
  }

  const personal: Record<string, BranchColumn> = {}
  for (const pony of roster) personal[pony.id] = add(personalBranch(pony))

  return { views, harmony, classes, personal, columns, all }
}

function buildColumn(
  branch: SkillBranch,
  views: Record<string, NodeView>,
  onPick: (id: string) => void,
): BranchColumn {
  const root = document.createElement('section')
  root.className = 'root-col'
  root.dataset.branch = branch.id

  const head = document.createElement('header')
  head.className = 'root-head'
  const title = document.createElement('h3')
  title.textContent = branch.title
  const note = document.createElement('p')
  note.className = 'root-note'
  note.textContent = branch.note
  head.append(title, note)

  const rows = document.createElement('div')
  rows.className = 'node-rows'
  for (const line of layout(branch.nodes)) {
    const row = document.createElement('div')
    row.className = line.length > 1 ? 'node-row is-fork' : 'node-row'
    for (const node of line) {
      const view = buildNode(node, onPick)
      views[node.id] = view
      row.appendChild(view.root)
    }
    rows.appendChild(row)
  }

  root.append(head, rows)
  return { root, branch }
}

function buildNode(node: SkillNode, onPick: (id: string) => void): NodeView {
  const root = document.createElement('button')
  root.type = 'button'
  root.className = node.ultimate ? 'node is-ult' : 'node'
  root.setAttribute('aria-pressed', 'false')

  const ring = document.createElement('span')
  ring.className = 'node-ring'
  const icon = nodeIcon(node)
  if (icon) {
    icon.className = 'node-icon'
    ring.appendChild(icon)
  }

  const level = document.createElement('b')
  level.className = 'node-level num'
  level.hidden = node.maxLevel === 1
  ring.appendChild(level)

  const label = document.createElement('span')
  label.className = 'node-label'
  label.textContent = node.name

  root.append(ring, label)
  root.addEventListener('click', () => onPick(node.id))

  return { node, root, level }
}

/**
 * Вузли по рядах. Ряд — це вузли однакової глибини: скільки вузлів треба
 * відкрити, щоб дійти до цього. Тому розвилка (два вузли з одного) стає
 * рядом із двох, а те, що їх зводить, — наступним рядом.
 *
 * Рівний ланцюжок дав би стовпчик заввишки з усю гілку («Гармонія» — це
 * десять вузлів поспіль), тому довгі гілки складаємо вдвоє: сусідні ряди
 * зливаються в один, поки колонка не вкладеться в MAX_ROWS.
 */
export function layout(nodes: readonly SkillNode[]): SkillNode[][] {
  const byId = new Map(nodes.map(node => [node.id, node]))
  const known = new Map<string, number>()

  const depthOf = (node: SkillNode): number => {
    const seen = known.get(node.id)
    if (seen !== undefined) return seen
    // Поки рахуємо — 0, щоб кільце вимог (якби воно колись з'явилося) не зациклило.
    known.set(node.id, 0)
    const parents = node.requires.map(id => byId.get(id)).filter((parent): parent is SkillNode => !!parent)
    const depth = parents.length === 0 ? 0 : 1 + Math.max(...parents.map(depthOf))
    known.set(node.id, depth)
    return depth
  }

  const rows: SkillNode[][] = []
  for (const node of nodes) {
    const depth = depthOf(node)
    ;(rows[depth] ??= []).push(node)
  }

  let packed = rows.filter(row => row && row.length > 0)
  while (packed.length > MAX_ROWS) {
    const merged: SkillNode[][] = []
    for (let i = 0; i < packed.length; i += 2) merged.push([...packed[i], ...(packed[i + 1] ?? [])])
    packed = merged
  }
  return packed
}
