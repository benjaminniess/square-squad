"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const { canvasWidth } = require('../../config/main');
const helpers = require('../../helpers/helpers');
const Obstacle = require('../obstacle');
const THICKNESS = 18;
/**
 * Beams that flash as a warning, then burn for a short while. Several of
 * them follow each other at random places.
 */
class Laser extends Obstacle {
    constructor(params = { slug: '' }) {
        params.slug = 'laser';
        super(params);
        this.init();
    }
    init() {
        const level = this.getLevel() * this.getSpeedMultiplicator();
        this.warningTime = Math.max(550, 1200 - level * 25);
        this.burnTime = 650;
        this.start = Date.now();
        const count = Math.min(3 + Math.floor(level / 6), 7);
        const gap = Math.max(350, 750 - level * 15);
        this.beams = [];
        for (let i = 0; i < count; i++) {
            this.beams.push({
                horizontal: helpers.getRandomInt(0, 2) === 0,
                position: helpers.getRandomInt(THICKNESS, canvasWidth - THICKNESS),
                startsAt: i * gap,
                body: null,
                done: false
            });
        }
    }
    beamShape(beam) {
        return beam.horizontal
            ? [canvasWidth / 2, beam.position, canvasWidth, THICKNESS]
            : [beam.position, canvasWidth / 2, THICKNESS, canvasWidth];
    }
    loop() {
        const elapsed = Date.now() - this.start;
        this.beams.forEach((beam) => {
            const time = elapsed - beam.startsAt;
            if (beam.done || time < this.warningTime) {
                return;
            }
            if (time < this.warningTime + this.burnTime) {
                if (!beam.body) {
                    const [x, y, width, height] = this.beamShape(beam);
                    beam.body = this.addRect(x, y, width, height);
                }
                return;
            }
            if (beam.body) {
                this.removeBody(beam.body);
            }
            beam.done = true;
        });
    }
    getWarnings() {
        const elapsed = Date.now() - this.start;
        return this.beams
            .filter((beam) => {
            const time = elapsed - beam.startsAt;
            return time >= 0 && time < this.warningTime;
        })
            .map((beam) => {
            const [x, y, width, height] = this.beamShape(beam);
            return Obstacle.rectVertices(x, y, width, height);
        });
    }
    isOver() {
        return this.beams.every((beam) => beam.done);
    }
}
module.exports = Laser;
