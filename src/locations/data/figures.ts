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
  draw('fallenstar',  '#d6392a', ['.#.', '###', '.#.']),     // хрест
  draw('honey',       '#ef8a38', ['##', '##', '#.']),        // «П»
  draw('ribbon',      '#ef6b86', ['#.', '#.', '#.', '##']),  // довга «Г»

  // 4★ — чотири клітинки
  draw('frosty',      '#9fe6d2', ['###', '.#.']),            // «Т»
  draw('candy',       '#b9a0e8', ['.##', '##.']),            // зигзаг
  draw('feather',     '#e3dd7e', ['##', '##']),              // квадрат
  draw('berry',       '#a8438a', ['#.', '#.', '##']),        // коротка «Г»
  draw('velvet',      '#e8a9bf', ['#', '#', '#', '#']),      // паличка
]

/** Фігура поні за її id. */
export const figureOf = (pony: string): Figure | undefined =>
  figures.find(figure => figure.pony === pony)
