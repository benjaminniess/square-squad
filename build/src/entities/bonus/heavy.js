"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const OthersEffect = require('./others-effect');
/**
 * Other players move at half speed
 */
class Heavy extends OthersEffect {
    constructor(params) {
        super(params);
        this.imgX = 100;
        this.imgY = 300;
    }
    getEffect() {
        return 'heavy';
    }
}
module.exports = Heavy;
