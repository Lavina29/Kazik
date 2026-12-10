/* Баффи поля. Поні на полі дає покращення, локація — додатковий бафф
   для своїх особливих поні, а накриті клітинки із зарядом ⚡ підсилюють усе.

   Усе зводиться до звичайних Bonuses (src/ponies/bonuses.ts), тож клікер
   нічого не знає про поле: він просто додає ці бонуси до постійних. */

import { sumBonuses, type BonusGift, type Bonuses } from '../ponies/bonuses.js'
import { Pony } from '../ponies/pony.js'
import '../ponies/roster.js' // реєструє поні в Pony.all
import { gridOf, placementCells } from './board.js'
import { locations } from './data/locations.js'
import type { BoardState, LocationDef, LocationPerk, Placement } from './types.js'

/** Скільки заряду дає одна накрита клітинка ⚡. */
export const CHARGE_PER_CELL = 0.5
/** Скільки % до всіх бітсів дає один пункт заряду (0.02 = +2%). */
export const ALL_PERCENT_PER_CHARGE = 0.02

/**
 * Звичайний бафф поні на полі — залежить від її класу й рідкості,
 * тому нова поні в roster.ts отримує його сама.
 */
export function figureBuff(pony: Pony): BonusGift {
  const five = pony.rarity === 5
  switch (pony.kind) {
    case 'earth':   return five ? { perSecond: 15, secondPercent: 0.05 } : { perSecond: 8, secondPercent: 0.03 }
    case 'pegasus': return five ? { perHoof: 10, hoofPercent: 0.05 } : { perHoof: 5, hoofPercent: 0.03 }
    case 'unicorn': return five ? { allPercent: 0.04, sparkLuck: 0.05 } : { allPercent: 0.02, sparkLuck: 0.03 }
  }
}

/** Особливий бафф цієї поні на цій локації (undefined — не особлива). */
export const perkOf = (location: LocationDef, pony: string): LocationPerk | undefined =>
  location.perks.find(perk => perk.pony === pony)

/** Заряд ⚡ локації: накриті клітинки із зарядом × CHARGE_PER_CELL. */
export function chargeOf(location: LocationDef, placements: readonly Placement[]): number {
  const grid = gridOf(location)
  const covered = placements
    .flatMap(placementCells)
    .filter(cell => grid.kinds[cell.y]?.[cell.x] === 'charge').length
  return covered * CHARGE_PER_CELL
}

/** Бафф однієї розставленої поні: звичайний плюс особливий, якщо він тут є. */
export function placementBuff(location: LocationDef, placement: Placement): BonusGift[] {
  const pony = Pony.findByName(placement.pony)
  if (!pony) return []
  const perk = perkOf(location, placement.pony)
  return perk ? [figureBuff(pony), perk.bonuses] : [figureBuff(pony)]
}

/** Усе, що дає одна локація: поні, особливі баффи й заряд. */
export function locationBonuses(location: LocationDef, placements: readonly Placement[]): Bonuses {
  const gifts = placements.flatMap(placement => placementBuff(location, placement))
  const charge = chargeOf(location, placements)
  if (charge > 0) gifts.push({ allPercent: charge * ALL_PERCENT_PER_CHARGE })
  return sumBonuses(gifts)
}

/** Усе, що дає поле в сумі по всіх локаціях — це додається до постійних бонусів гри. */
export function boardBonuses(board: BoardState): Bonuses {
  const parts = locations.flatMap(location => {
    const placements = board[location.id]
    return placements?.length ? [locationBonuses(location, placements)] : []
  })
  return sumBonuses(parts)
}

