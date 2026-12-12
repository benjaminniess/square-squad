"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Bonus = require('../bonus');
/**
 * Base for the bonus that put an effect (ice, heavy, fog...) on every other
 * alive player for a while. The effect itself is applied by the players
 * manager (physics) or by the front (drawing).
 */
class OthersEffect extends Bonus {
    getEffect() {
        return '';
    }
    getDuration() {
        return 4000;
    }
    onTrigger() {
        return new Promise((resolve) => {
            let playersManager = this.getGame().getPlayersManager();
            let playerID = this.getPlayerID();
            let duration = this.getDuration();
            Object.keys(playersManager.getPlayersData()).forEach((otherID) => {
                if (otherID !== playerID) {
                    playersManager.addEffect(otherID, this.getEffect(), duration);
                }
            });
            setTimeout(() => {
                playersManager.uptadePlayerSingleData(playerID, 'bonusBlinking', false);
                resolve(true);
            }, duration);
        });
    }
}
module.exports = OthersEffect;
