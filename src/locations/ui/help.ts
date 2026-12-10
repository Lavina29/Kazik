/* Довідка про режим локацій: що це, як ставити фігури, звідки беруться баффи.

   Текст живе тут, а не в розмітці, бо він однаковий на карті й на полі.
   Числа заряду беруться з правил (buffs.ts), щоб довідка не розійшлася
   з грою, коли ці числа колись поміняють. */

import { ALL_PERCENT_PER_CHARGE, CHARGE_PER_CELL } from '../buffs.js'

interface Section {
  heading: string
  lines: readonly string[]
}

const chargeText = (): string => {
  const perCell = String(CHARGE_PER_CELL).replace('.', ',')
  const percent = Math.round(ALL_PERCENT_PER_CHARGE * 100)
  return 'Клітинка із ⚡, накрита фігурою, дає ' + perCell + ' заряду, '
    + 'а кожен пункт заряду — +' + percent + '% до всіх бітсів. '
    + 'Тому вигідно накривати саме їх.'
}

const SECTIONS: readonly Section[] = [
  {
    heading: 'Що це за режим',
    lines: [
      'Локації — це місце, де вибиті на банері поні працюють на вас постійно.',
      'Кожна поні має власну фігуру з клітинок. Поставили фігуру на поле локації — '
        + 'поні дає бафф, і він діє в клікері, поки вона там стоїть.',
    ],
  },
  {
    heading: 'Як поставити поні',
    lines: [
      'Клацніть поні у списку праворуч — її фігура візьметься «в руку».',
      'Наведіть на поле: підсвітка покаже, куди вона ляже. Зелена — влізе, червона — ні.',
      'Клацніть по полю, щоб поставити. Клік по вже поставленій фігурі знімає її назад у руку.',
      'R або права кнопка миші — повернути фігуру, F — віддзеркалити, Esc — прибрати з руки.',
    ],
  },
  {
    heading: 'Клітинки поля',
    lines: [
      'Звичайна клітинка — вільна, фігура стає на неї.',
      'Заштрихована — заблокована: ані фігури, ані заряду.',
      chargeText(),
    ],
  },
  {
    heading: 'Звідки баффи',
    lines: [
      'Будь-яка поні на полі дає бафф за своїм класом і рідкістю: земна — бітси щосекунди, '
        + 'пегас — за клік, єдиноріг — усі бітси та Іскри.',
      'А на «своїй» локації вона дає ще й особливий бафф — вони перелічені в бічному меню «Баффи».',
      'Там же видно підсумок цього поля й усіх полів разом.',
    ],
  },
  {
    heading: 'Правила, про які легко забути',
    lines: [
      'Одна поні стоїть лише на одній локації. Поставите її в іншому краю — вона переїде.',
      'Поні, чия ульта зараз обрана в клікері, на поле не стає. І навпаки: ту, що стоїть на полі, '
        + 'не вибрати в клікері, поки не знімете.',
      'Бічне меню ліворуч перемикає локації, не виходячи на карту.',
    ],
  },
]

/**
 * Підключити кнопку «?» до вікна з довідкою. Викликається раз на сторінку.
 *
 * Якщо розмітки довідки на сторінці немає — просто попереджає й виходить.
 * Довідка другорядна, і через неї не має падати все інше: браузер інколи
 * тримає в кеші стару сторінку поруч зі свіжим скриптом.
 */
export function createHelp(): void {
  const dialog = document.getElementById('helpDialog')
  const button = document.getElementById('helpButton')
  if (!(dialog instanceof HTMLDialogElement) || !button) {
    console.warn('Розмітки довідки на сторінці немає — кнопку «?» пропущено. Спробуйте оновити сторінку з Ctrl+F5.')
    return
  }

  const title = document.createElement('h2')
  title.id = 'helpTitle'
  title.textContent = 'Як працюють локації'

  const close = document.createElement('button')
  close.type = 'button'
  close.className = 'help-close'
  close.textContent = 'Зрозуміло'
  close.addEventListener('click', () => dialog.close())

  const body = document.createElement('div')
  body.className = 'help-body'
  for (const section of SECTIONS) {
    const heading = document.createElement('h3')
    heading.textContent = section.heading
    const list = document.createElement('ul')
    for (const line of section.lines) {
      const item = document.createElement('li')
      item.textContent = line
      list.appendChild(item)
    }
    body.append(heading, list)
  }

  dialog.append(title, body, close)
  button.addEventListener('click', () => dialog.showModal())

  // Клік повз вікно (по затемненню) теж закриває.
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close()
  })
}
