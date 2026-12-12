"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const OthersEffect = require('./others-effect');
/**
 * Other players slide: they accelerate and stop slowly
 */
class Ice extends OthersEffect {
    constructor(params) {
        super(params);
        this.imgX = 0;
        this.imgY = 300;
    }
    getEffect() {
        return 'ice';
    }
}
module.exports = Ice;
