/* Шість матеріалів: по одному на кожен клас і кожну рідкість.
   Ульту й пасивки поні можна качати лише «своїм» матеріалом —
   тобто матеріалом її класу та її рідкості.

   Кожному — свій камінець із набору заставки, щоб матеріали й банер
   виглядали однією грою. Клас задає родину кольорів (земні — теплі,
   пегаси — блакитні, єдинороги — бузково-рожеві), рідкість — відтінок
   усередині неї. */

import type { PonyKind, Rarity } from '../ponies/pony.js'
import type { Material } from './types.js'

export const materialCatalog: Material[] = [
  { id: 'earthGem',     name: 'Земляний самоцвіт', stone: 'orange',     kind: 'earth',   rarity: 4 },
  { id: 'harvestHeart', name: 'Серце врожаю',      stone: 'red',        kind: 'earth',   rarity: 5 },
  { id: 'cloudFeather', name: 'Хмарне перо',       stone: 'light-blue', kind: 'pegasus', rarity: 4 },
  { id: 'stormSpark',   name: 'Громова іскра',     stone: 'blue',       kind: 'pegasus', rarity: 5 },
  { id: 'magicCrystal', name: 'Магічний кристал',  stone: 'purple',     kind: 'unicorn', rarity: 4 },
  { id: 'starDust',     name: 'Зоряний пил',       stone: 'pink',       kind: 'unicorn', rarity: 5 },
]

/** Шлях до камінця матеріалу — однаковий для всіх сторінок у public/. */
export const stoneUrl = (material: Material): string => 'img/stones/' + material.stone + '.png'

const byId = new Map(materialCatalog.map(material => [material.id, material]))

export const findMaterial = (id: string): Material | undefined => byId.get(id)

/** Матеріал, яким качається конкретна поні. */
export function materialFor(kind: PonyKind, rarity: Rarity): Material {
  const material = materialCatalog.find(item => item.kind === kind && item.rarity === rarity)
  if (!material) throw new Error('Немає матеріалу для ' + kind + ' ' + rarity + '★')
  return material
}
