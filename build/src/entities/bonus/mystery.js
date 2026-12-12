"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Bonus = require('../bonus');
/**
 * Shows a "?" on the board, and becomes a random bonus when taken
 */
class Mystery extends Bonus {
    constructor(params) {
        super(params);
        this.imgX = 100;
        this.imgY = 400;
    }
    /**
     * Picks a bonus from the registry, using the weights
     *
     * @param {string[]} slugs: only pick among these ones (all when empty)
     */
    static pickBonus(slugs = []) {
        const registry = require('./registry');
        let entries = registry.filter((entry) => slugs.includes(entry.slug));
        if (entries.length === 0) {
            entries = registry;
        }
        const total = entries.reduce((sum, b) => sum + b.weight, 0);
        let draw = Math.random() * total;
        for (const entry of entries) {
            draw -= entry.weight;
            if (draw < 0) {
                return entry.bonus;
            }
        }
        return entries[0].bonus;
    }
    trigger(playerID) {
        // Becomes one of the bonus chosen for this game
        const RealBonus = Mystery.pickBonus(this.getGame().getBonusManager().getTypes());
        const realBonus = new RealBonus({ game: this.getGame() });
        // From now on, show the real bonus icon
        this.imgX = realBonus.imgX;
        this.imgY = realBonus.imgY;
        this.playerID = playerID;
        this.isTriggeredState = true;
        this.realBonus = realBonus;
        return realBonus.trigger(playerID);
    }
    getExtraData() {
        return this.realBonus ? this.realBonus.getExtraData() : {};
    }
}
module.exports = Mystery;
