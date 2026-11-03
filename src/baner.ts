import { Pull } from "./core.js";
import {Character} from "./char.js";

const Mari = new Character("Mari", 5, false)
const Artem = new Character("Artem", 5, true)
const German = new Character("German", 5, true)
const Mykola = new Character("Mykola", 4, false)
const Mykyta = new Character("Mykyta", 4, false)
const Tyhin = new Character("Tyhin", 4, true)
const Georgiy = new Character("Georgiy", 4, true)
const Misha = new Character("Misha", 4, true)


const pullHistory: number[] = []

const drop = (baner: Pull) => {
        if (baner.pulling_5()){
            const fiveStarCharacters = Character.findByRarity(5)
            if (baner.random(0, 1) === 1 || baner.garant) {
                const i = baner.random(0, Character.findNonStandartChar(fiveStarCharacters).length - 1)
                let char = Character.findNonStandartChar(fiveStarCharacters)[i]
                baner.garant = false
                console.log(char)
            }
            else{
                const j = baner.random(0, Character.findStandartChar(fiveStarCharacters).length - 1)
                let standartChar = Character.findStandartChar(fiveStarCharacters)[j]
                baner.garant = true
                console.log(standartChar)
            }
            pullHistory.push(5)
        }
        else if (baner.pulling_4()){
            const fourStarCharacters = Character.findByRarity(4)
            if (baner.random(0, 1) === 1 || baner.garant_4) {
                const n = baner.random(0, Character.findNonStandartChar(fourStarCharacters).length - 1)
                let char = Character.findNonStandartChar(fourStarCharacters)[n]
                baner.garant_4 = false
                console.log(char)
            }
            else{
                const m = baner.random(0, Character.findStandartChar(fourStarCharacters).length - 1)
                let standartChar = Character.findStandartChar(fourStarCharacters)[m]
                baner.garant_4 = true
                console.log(standartChar)
            }
            pullHistory.push(4)
        }
        else{
            pullHistory.push(3)
        }
}

const banerChar = new Pull();

for (let i = 0; i < 100; i++) {
    drop(banerChar)
}