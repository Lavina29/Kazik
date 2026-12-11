/* Де лежить арт поні. Файл знаходять за постійним id, а не за ім'ям:
   ім'я — лише підпис, його переписують вільно (див. pony.ts).

   Шлях відносний до сторінки, бо картинку вставляє розмітка:
   'velvet' -> public/img/ponies/velvet.png */

export const ponyArtUrl = (ponyId: string): string => 'img/ponies/' + ponyId + '.png'

/** Аватарка — квадратний портрет голови: 'velvet' -> img/ponies/head/velvet.png
    Такий файл не обов'язковий: де його немає, сторінка бере повний арт. */
export const ponyHeadUrl = (ponyId: string): string => 'img/ponies/head/' + ponyId + '.png'
