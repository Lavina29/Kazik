/* Чим платять за вузол: значок валюти й та сама валюта словами.

   Вузли ульти та пасивок коштують «свого» матеріалу поні, тож у них
   замість монетки стоїть камінець — той самий, що в гаманці матеріалів. */

import { findMaterial, stoneUrl } from '../materials/catalog.js'
import type { Material } from '../materials/types.js'
import type { SkillNode } from '../ponies/trees.js'
import { iconImage } from '../shared/dom.js'
import { currencyIcon, currencyWord } from '../shared/ui/currency.js'

export const materialOf = (node: SkillNode): Material | undefined =>
  node.cost.materialId ? findMaterial(node.cost.materialId) : undefined

/** Картинка валюти вузла. Камінця без малюнка не буває, але підстрахуємось. */
export function nodeIcon(node: SkillNode): HTMLImageElement | null {
  if (node.cost.currency !== 'material') return currencyIcon(node.cost.currency)
  const material = materialOf(node)
  return material ? iconImage(stoneUrl(material), material.name) : null
}

/** Та сама валюта словами — у підказці картинки не буває. */
export function nodeCurrencyWord(node: SkillNode): string {
  if (node.cost.currency === 'material') return materialOf(node)?.name ?? 'матеріалу'
  return currencyWord(node.cost.currency)
}
