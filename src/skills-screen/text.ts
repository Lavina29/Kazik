/* Тексти древа навичок: перетворюємо набір бонусів на людське речення.
   Описи ніде не дублюються — вони завжди збігаються з числами. */

import { bonusKeys, type BonusGift, type Bonuses } from '../ponies/bonuses.js'
import type { SkillNode } from '../ponies/trees.js'
import { formatDuration, formatNumber, formatPercent } from '../shared/format.js'

const BONUS_TEXT: Record<keyof Bonuses, (value: number) => string> = {
  perHoof:          value => '+' + formatNumber(value) + ' бітсів за клік',
  perSecond:        value => '+' + formatNumber(value) + ' бітсів щосекунди',
  hoofPercent:      value => formatPercent(value) + ' до бітсів за клік',
  secondPercent:    value => formatPercent(value) + ' до бітсів щосекунди',
  allPercent:       value => formatPercent(value) + ' до всіх бітсів',
  critChance:       value => formatPercent(value) + ' шансу критичного кліку',
  critPower:        value => formatPercent(value) + ' до сили криту',
  boostTimePercent: value => formatPercent(value) + ' до тривалості бустів',
  sparkLuck:        value => formatPercent(value) + ' шансу на додаткову Іскру',
  energyPerClick:   value => '+' + value + ' енергії ульти за клік',
  ultPowerPercent:  value => formatPercent(value) + ' до сили ульти',
  ultSeconds:       value => '+' + value + ' с. до тривалості ульти',
}

/** Кожен бонус окремим рядком — для списку в шухляді баффів. */
export const bonusLines = (gift: BonusGift): string[] =>
  bonusKeys.filter(key => gift[key]).map(key => BONUS_TEXT[key](gift[key]!))

/** «+5 бітсів щосекунди, +2% до всіх бітсів» */
export const describeBonuses = (gift: BonusGift): string => bonusLines(gift).join(', ')

/** Повний опис вузла древа для картки. */
export function describeNode(node: SkillNode): string {
  const lines: string[] = []

  const gift = describeBonuses(node.bonuses)
  lines.push(node.maxLevel > 1 ? gift + ' за рівень' : gift)

  if (node.ultimate) {
    lines.push('Діє ' + formatDuration(node.ultimate.durationSec) +
      ', потрібно ' + node.ultimate.energyCost + ' енергії')
  }
  if (node.note) lines.push(node.note)

  return lines.join('. ')
}
