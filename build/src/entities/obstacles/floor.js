"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const { canvasWidth } = require('../../config/main');
const helpers = require('../../helpers/helpers');
const Obstacle = require('../obstacle');
const _ = require('lodash');
const GRID = 5;
const TILE = canvasWidth / GRID;
/**
 * The screen is a 5x5 grid: some tiles light up, then become deadly for a
 * moment. Three waves, each one with other tiles.
 */
class Floor extends Obstacle {
    constructor(params = { slug: '' }) {
        params.slug = 'floor';
        super(params);
        this.init();
    }
    init() {
        const level = this.getLevel() * this.getSpeedMultiplicator();
        this.warningTime = Math.max(700, 1400 - level * 20);
        this.burnTime = 700;
        this.start = Date.now();
        // Never all the tiles: there is always somewhere safe to go
        const count = Math.min(9 + Math.floor(level / 3), GRID * GRID - 5);
        const allTiles = _.range(GRID * GRID);
        this.waves = _.range(3).map((i) => ({
            startsAt: i * (this.warningTime + this.burnTime + 150),
            tiles: _.sampleSize(allTiles, count),
            bodies: [],
            done: false
        }));
    }
    tileShape(tile) {
        const x = (tile % GRID) * TILE + TILE / 2;
        const y = Math.floor(tile / GRID) * TILE + TILE / 2;
        // A little smaller than the tile so that the grid can be seen
        return [x, y, TILE - 6, TILE - 6];
    }
    loop() {
        const elapsed = Date.now() - this.start;
        this.waves.forEach((wave) => {
            const time = elapsed - wave.startsAt;
            if (wave.done || time < this.warningTime) {
                return;
            }
            if (time < this.warningTime + this.burnTime) {
                if (wave.bodies.length === 0) {
                    wave.bodies = wave.tiles.map((tile) => {
                        const [x, y, width, height] = this.tileShape(tile);
                        return this.addRect(x, y, width, height);
                    });
                }
                return;
            }
            wave.bodies.forEach((body) => this.removeBody(body));
            wave.bodies = [];
            wave.done = true;
        });
    }
    getWarnings() {
        const elapsed = Date.now() - this.start;
        let warnings = [];
        this.waves.forEach((wave) => {
            const time = elapsed - wave.startsAt;
            if (time >= 0 && time < this.warningTime) {
                wave.tiles.forEach((tile) => {
                    const [x, y, width, height] = this.tileShape(tile);
                    warnings.push(Obstacle.rectVertices(x, y, width, height));
                });
            }
        });
        return warnings;
    }
    isOver() {
        return this.waves.every((wave) => wave.done);
    }
}
module.exports = Floor;
