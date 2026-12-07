/* Правила древа: що відкрито, скільки коштує наступний рівень і які
   бонуси з усього цього виходять. Чисті функції — без стану й без DOM. */

import { scaleBonuses, sumBonuses, type Bonuses } from './bonuses.js'
import type { Pony } from './pony.js'
import { classBranches, harmonyBranch, personalBranch, type SkillBranch, type SkillNode } from './trees.js'

/** Скільки рівнів кожного вузла куплено. Вузлів без запису — нуль. */
export type SkillLevels = Readonly<Record<string, number>>

export const levelOf = (levels: SkillLevels, id: string): number => levels[id] ?? 0

/** Ціна наступного рівня: кожен рівень дорожчає в node.growth разів. */
export const nodeCost = (node: SkillNode, level: number): number =>
  Math.ceil(node.cost.amount * Math.pow(node.growth, level))

export const isNodeMaxed = (node: SkillNode, levels: SkillLevels): boolean =>
  levelOf(levels, node.id) >= node.maxLevel

/** Вузол відкривається, коли куплені всі, від яких він залежить. */
export const isNodeUnlocked = (node: SkillNode, levels: SkillLevels): boolean =>
  node.requires.every(id => levelOf(levels, id) > 0)

/** Яких вузлів бракує, щоб відкрити цей. */
export const missingRequirements = (node: SkillNode, levels: SkillLevels): string[] =>
  node.requires.filter(id => levelOf(levels, id) === 0)

/**
 * Гілки, що працюють просто зараз: стовбур — завжди, класова й персональна —
 * лише за обрану поні. Куплене в інших гілках нікуди не зникає, просто мовчить.
 */
export function activeBranches(pony: Pony | null): SkillBranch[] {
  if (!pony) return [harmonyBranch]
  return [harmonyBranch, classBranches[pony.kind], personalBranch(pony)]
}

/**
 * Постійні бонуси: усе куплене в активних гілках, помножене на рівень.
 * Ульта сюди не входить — вона діє лише поки ввімкнена (див. PonyClicker).
 */
export function permanentBonuses(levels: SkillLevels, pony: Pony | null): Bonuses {
  const gifts = activeBranches(pony)
    .flatMap(branch => branch.nodes)
    .filter(node => !node.ultimate && levelOf(levels, node.id) > 0)
    .map(node => scaleBonuses(node.bonuses, levelOf(levels, node.id)))
  return sumBonuses(gifts)
}
