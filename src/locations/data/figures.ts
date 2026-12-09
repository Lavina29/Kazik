/* Дані: фігура кожної поні. Унікальна — її форму не ділить ніхто інший
   (навіть після поворотів і віддзеркалення; це перевіряє test/locations.test.ts).

   П'ятизіркові поні мають фігури з п'яти клітинок, чотиризіркові — з чотирьох.
   Нова поні в roster.ts без запису тут просто не зможе стати на поле —
   тест нагадає додати фігуру. */

import type { Cell, Figure } from '../types.js'

/** «Намалювати» фігуру: # — клітинка фігури, решта — порожнє місце. */
function draw(pony: string, color: string, rows: readonly string[]): Figure {
  const cells: Cell[] = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === '#') cells.push({ x, y })
  })
  return { pony, color, cells }
}

export const figures: readonly Figure[] = [
  // 5★ — п'ять клітинок
  draw('Mari',    '#b266ff', ['.#.', '###', '.#.']),       // хрест
  draw('Artem',   '#ff9a3c', ['##', '##', '#.']),          // «П»
  draw('German',  '#4fc3ff', ['#.', '#.', '#.', '##']),    // довга «Г»

  // 4★ — чотири клітинки
  draw('Mykola',  '#5be3d1', ['###', '.#.']),              // «Т»
  draw('Mykyta',  '#ff6ec7', ['.##', '##.']),              // зигзаг
  draw('Tyhin',   '#8bd450', ['##', '##']),                // квадрат
  draw('Georgiy', '#ffd84a', ['#.', '#.', '##']),          // коротка «Г»
  draw('Misha',   '#ff6b6b', ['#', '#', '#', '#']),        // паличка
]

export const figureOf = (pony: string): Figure | undefined =>
  figures.find(figure => figure.pony === pony)
