/* Модель персонажа: самі дані + пошук по списку. Нічого не друкує. */

export type Rarity = 5 | 4

export class Character {
    /** Усі створені персонажі. Реєстрація відбувається в конструкторі. */
    static readonly all: Character[] = []

    name: string = ""
    raryti: Rarity = 5
    /** true — стандартний персонаж (не банерний) */
    standart: boolean = false

    constructor(name: string, raryti: Rarity, standart: boolean) {
        this.name = name
        this.raryti = raryti
        this.standart = standart
        Character.all.push(this)
    }

    static findByRarity(rarity: Rarity): Character[] {
        return Character.all.filter(character => character.raryti === rarity)
    }
    static findStandardChar(a: Character[]): Character[] {
        return a.filter(character => character.standart === true)
    }
    static findNonStandartChar(b: Character[]): Character[] {
        return b.filter(character => character.standart === false)
    }
}
