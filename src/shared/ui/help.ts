/* Кнопка «?» і вікно довідки. Спільні для всіх сторінок: розмітка однакова
   (#helpButton і <dialog id="helpDialog">), а текст кожна сторінка передає свій.

   Вікно — звичайний <dialog>, тож Esc, затемнення й перехоплення фокуса
   бере на себе браузер. */

/** Розділ довідки: заголовок і кілька рядків під ним. */
export interface HelpSection {
  heading: string
  lines: readonly string[]
}

/**
 * Підключити кнопку «?» до вікна з довідкою. Викликається раз на сторінку.
 *
 * Якщо розмітки довідки на сторінці немає — просто попереджає й виходить.
 * Довідка другорядна, і через неї не має падати все інше: браузер інколи
 * тримає в кеші стару сторінку поруч зі свіжим скриптом.
 */
export function createHelp(sections: readonly HelpSection[], title = 'Як це працює'): void {
  const dialog = document.getElementById('helpDialog')
  const button = document.getElementById('helpButton')
  if (!(dialog instanceof HTMLDialogElement) || !button) {
    console.warn('Розмітки довідки на сторінці немає — кнопку «?» пропущено. Спробуйте оновити сторінку з Ctrl+F5.')
    return
  }

  const heading = document.createElement('h2')
  heading.id = 'helpTitle'
  heading.textContent = title

  const close = document.createElement('button')
  close.type = 'button'
  close.className = 'help-close'
  close.textContent = 'Зрозуміло'
  close.addEventListener('click', () => dialog.close())

  const body = document.createElement('div')
  body.className = 'help-body'
  for (const section of sections) {
    const sectionHeading = document.createElement('h3')
    sectionHeading.textContent = section.heading
    const list = document.createElement('ul')
    for (const line of section.lines) {
      const item = document.createElement('li')
      item.textContent = line
      list.appendChild(item)
    }
    body.append(sectionHeading, list)
  }

  dialog.replaceChildren(heading, body, close)
  button.addEventListener('click', () => dialog.showModal())

  // Клік повз вікно (по затемненню) теж закриває.
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close()
  })
}
