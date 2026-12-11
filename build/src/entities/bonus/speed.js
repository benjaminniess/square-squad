"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Bonus = require('../bonus');
class Speed extends Bonus {
    constructor(params) {
        super(params);
        this.imgX = 0;
        this.imgY = 0;
    }
    onTrigger() {
        return new Promise((resolve, reject) => {
            let game = this.getGame();
            let playerID = this.getPlayerID();
            let playerData = game.getPlayersManager().getPlayerData(playerID);
            playerData.speedMultiplicator *= 1.5;
            setTimeout(function () {
                // Same object as in the players manager: no need to set it back, which
                // would bring back a player who left or overwrite a newer round's data
                playerData.speedMultiplicator = 1;
                resolve(true);
            }, this.getDuration());
        });
    }
}
module.exports = Speed;
