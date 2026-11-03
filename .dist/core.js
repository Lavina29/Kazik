export class Pull {
    garant = false;
    garant_4 = false;
    pulls = 0;
    pulls_4 = 0;
    initial_chance_5 = 0.6;
    chance = this.initial_chance_5;
    initial_chance_4 = 5.1;
    random = (min, max) => {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    };
    pulling_5() {
        const res = (this.random(0, 10000)) / 100;
        if (this.pulls >= 90 || res <= this.chance) {
            console.log("WOW 5 Star character!!!");
            console.log(this.pulls);
            this.pulls = 0;
            this.chance = this.initial_chance_5;
            return true;
        }
        if (this.pulls >= 73) {
            this.chance += 5.8;
        }
        if (this.pulls < 90)
            this.pulls++;
        return false;
    }
    pulling_4() {
        const res = (this.random(0, 10000)) / 100;
        if (this.pulls_4 >= 10 || res <= this.initial_chance_4) {
            console.log("4 star, not bad");
            console.log(this.pulls_4);
            this.pulls_4 = 0;
            return true;
        }
        else
            this.pulls_4++;
        return false;
    }
}
// const Baner = new Pull();
// for (let i = 0; i < 100; i++) {
//     Baner.drop();
// }
// console.log(pullHistory)
//# sourceMappingURL=core.js.map