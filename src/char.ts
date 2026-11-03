export class Character {
    static readonly all: Character[] = [];

    name: string = "";
    raryti: 5 | 4 = 5;
    standart: boolean = false;

    constructor(name: string, raryti: 5 | 4, standart: boolean) {
        this.name = name;
        this.raryti = raryti;
        this.standart = standart;
        Character.all.push(this);
    }

    static findByRarity(rarity: 5 | 4): Character[] {
        return Character.all.filter(character => character.raryti === rarity);
    }
    static findStandartChar(a: Character[]): Character[]{
        return a.filter(character => character.standart === true);
    }
    static findNonStandartChar(b: Character[]): Character[]{
        return b.filter(character => character.standart === false);
    }
}

// const Mari = new Character("Mari", 5, false)
// const Artem = new Character("Artem", 5, true)
// const German = new Character("German", 5, true)
// const Mykola = new Character("Mykola", 4, false)
// const Mykyta = new Character("Mykyta", 4, false)

