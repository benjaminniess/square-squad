"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const helpers = require('../helpers/helpers');
const Mystery = require('../entities/bonus/mystery');
const registry = require('../entities/bonus/registry');
// Every bonus slug a game can use
const ALL_TYPES = [...registry.map((entry) => entry.slug), 'mystery'];
const _ = require('lodash');
class BonusManager {
    bonusList;
    game;
    frequency;
    lastBonusTime;
    types = [...ALL_TYPES];
    constructor(game) {
        this.bonusList = [];
        this.game = game;
        this.frequency = 5;
        this.lastBonusTime = null;
    }
    getBonus() {
        return this.bonusList;
    }
    getGame() {
        return this.game;
    }
    getFrequency() {
        return this.frequency;
    }
    resetBonus() {
        this.bonusList = [];
    }
    setFrequency(frequency) {
        this.frequency = frequency;
    }
    static getAllTypes() {
        return [...ALL_TYPES];
    }
    getTypes() {
        return this.types;
    }
    /**
     * Chooses which bonus can appear: unknown slugs are ignored, an empty list
     * means no bonus at all
     */
    setTypes(types) {
        this.types = ALL_TYPES.filter((slug) => types.includes(slug));
    }
    maybeInitBonus() {
        // Avoid 2 bonus at the same second
        if (this.lastBonusTime && this.lastBonusTime > process.hrtime()[0] - 2) {
            return;
        }
        if (this.getFrequency() === 0 || this.types.length === 0) {
            return;
        }
        if (helpers.getRandomInt(1, 2500 / this.getFrequency()) === 1) {
            this.initBonus();
            this.lastBonusTime = process.hrtime()[0];
        }
    }
    initBonus(params = {}) {
        params.game = this.getGame();
        const others = this.types.filter((slug) => slug !== 'mystery');
        const withMystery = this.types.includes('mystery');
        if (others.length === 0 && !withMystery) {
            return;
        }
        // One bonus out of 8 is a mystery box (or all of them if it is the only
        // one chosen)
        const BonusClass = withMystery && (others.length === 0 || helpers.getRandomInt(1, 9) === 1)
            ? Mystery
            : Mystery.pickBonus(others);
        this.bonusList.push(new BonusClass(params));
    }
    getActiveBonus() {
        let activeBonus = [];
        _.forEach(this.getBonus(), (bonus, bonusKey) => {
            if (!bonus.isTriggered()) {
                activeBonus.push(bonus);
            }
        });
        return activeBonus;
    }
}
module.exports = BonusManager;
