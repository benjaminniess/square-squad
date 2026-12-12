"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Every bonus that can appear on the board, with its weight (a weight of 2
 * appears twice as often as a weight of 1)
 */
module.exports = [
    { bonus: require('./speed'), weight: 1 },
    { bonus: require('./score-changer'), weight: 2 },
    { bonus: require('./invincible'), weight: 1 },
    { bonus: require('./ice'), weight: 1 },
    { bonus: require('./heavy'), weight: 1 },
    { bonus: require('./fog'), weight: 1 },
    { bonus: require('./shockwave'), weight: 1 }
];
