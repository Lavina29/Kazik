/* Три дочірні класи поні. Самі по собі вони лише кажуть, хто є хто:
   бонуси класу лежать у відповідній гілці древа (trees.ts), а особисті
   ульта й пасивки — у контракті кожної поні (skills.ts). */

import { Pony } from './pony.js'

/** Земні поні: врожай і витривалість — пасивний дохід та довші бусти. */
export class EarthPony extends Pony {
  readonly kind = 'earth' as const
  readonly kindName = 'Земна поні'
  readonly icon = '🌾'
}

/** Пегаси: швидкість — бітси за клік і критичні кліки. */
export class Pegasus extends Pony {
  readonly kind = 'pegasus' as const
  readonly kindName = 'Пегас'
  readonly icon = '☁️'
}

/** Єдинороги: магія — відсотки до всього, Іскри та сильніша ульта. */
export class Unicorn extends Pony {
  readonly kind = 'unicorn' as const
  readonly kindName = 'Єдиноріг'
  readonly icon = '🦄'
}
