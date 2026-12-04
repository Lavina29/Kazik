import { Pull } from "./gacha/core.js"
// import { Character } from "./char.js"
import { drop } from "./gacha/baner.js"

const banerChar = new Pull() 

for (let i = 0;  i < 100;  i++) {
    drop(banerChar)
}