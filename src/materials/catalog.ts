/* Шість матеріалів: по одному на кожен клас і кожну рідкість.
   Ульту й пасивки поні можна качати лише «своїм» матеріалом —
   тобто матеріалом її класу та її рідкості. */

import type { PonyKind, Rarity } from '../ponies/pony.js'
import type { Material } from './types.js'

export const materialCatalog: Material[] = [
  { id: 'earthGem',     name: 'Земляний самоцвіт', icon: '🟢', kind: 'earth',   rarity: 4 },
  { id: 'harvestHeart', name: 'Серце врожаю',      icon: '🍏', kind: 'earth',   rarity: 5 },
  { id: 'cloudFeather', name: 'Хмарне перо',       icon: '🪶', kind: 'pegasus', rarity: 4 },
  { id: 'stormSpark',   name: 'Громова іскра',     icon: '⚡', kind: 'pegasus', rarity: 5 },
  { id: 'magicCrystal', name: 'Магічний кристал',  icon: '🔮', kind: 'unicorn', rarity: 4 },
  { id: 'starDust',     name: 'Зоряний пил',       icon: '✦',  kind: 'unicorn', rarity: 5 },
]

const byId = new Map(materialCatalog.map(material => [material.id, material]))

export const findMaterial = (id: string): Material | undefined => byId.get(id)

/** Матеріал, яким качається конкретна поні. */
export function materialFor(kind: PonyKind, rarity: Rarity): Material {
  const material = materialCatalog.find(item => item.kind === kind && item.rarity === rarity)
  if (!material) throw new Error('Немає матеріалу для ' + kind + ' ' + rarity + '★')
  return material
}
