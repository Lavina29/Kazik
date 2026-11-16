import { Pull } from "./core.js"
// import { Character } from "./char.js"
import { drop } from "./baner.js"

const banerChar = new Pull() 

for (let i = 0;  i < 100;  i++) {
    drop(banerChar)
}