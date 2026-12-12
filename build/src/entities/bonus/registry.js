"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Every bonus that can appear on the board, with its weight (a weight of 2
 * appears twice as often as a weight of 1). The slug is what the lobby sends
 * to choose which bonus a game uses.
 */
module.exports = [
    { slug: 'speed', bonus: require('./speed'), weight: 1 },
    { slug: 'points', bonus: require('./score-changer'), weight: 2 },
    { slug: 'shield', bonus: require('./invincible'), weight: 1 },
    { slug: 'ice', bonus: require('./ice'), weight: 1 },
    { slug: 'heavy', bonus: require('./heavy'), weight: 1 },
    { slug: 'fog', bonus: require('./fog'), weight: 1 },
    { slug: 'shockwave', bonus: require('./shockwave'), weight: 1 }
];
