/* Склад банера — лише дані. Щоб додати персонажа, правимо тільки цей файл. */

import { Character } from "./char.js"

/** Створення персонажа одразу реєструє його в Character.all. */
export const roster: Character[] = [
    new Character("Mari", 5, false),
    new Character("Artem", 5, true),
    new Character("German", 5, true),
    new Character("Mykola", 4, false),
    new Character("Mykyta", 4, false),
    new Character("Tyhin", 4, true),
    new Character("Georgiy", 4, true),
    new Character("Misha", 4, true),
]
