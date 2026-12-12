"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const { canvasWidth } = require('../../config/main');
const helpers = require('../../helpers/helpers');
const Matter = require('matter-js');
const Obstacle = require('../obstacle');
const LENGTH = 620;
const THICKNESS = 18;
/**
 * A bar spinning around the center of the screen, faster and faster. It
 * does not reach the corners: they are the safe spots.
 */
class Propeller extends Obstacle {
    constructor(params = { slug: '' }) {
        params.slug = 'propeller';
        super(params);
        this.init();
    }
    init() {
        const level = this.getLevel() * this.getSpeedMultiplicator();
        this.start = Date.now();
        this.warningTime = 1000;
        this.spinTime = 6500;
        this.startAngle = Math.random() * Math.PI;
        this.turn = helpers.getRandomInt(0, 2) === 0 ? 1 : -1;
        // Radians per second, at the start and at the end of the spin
        this.startSpeed = 0.5;
        this.endSpeed = Math.min(1.4 + level * 0.04, 2.2);
        this.bar = null;
        this.done = false;
    }
    angleAt(spinning) {
        const t = spinning / 1000;
        const duration = this.spinTime / 1000;
        const turned = this.startSpeed * t +
            ((this.endSpeed - this.startSpeed) * t * t) / (2 * duration);
        return this.startAngle + this.turn * turned;
    }
    loop() {
        if (this.done) {
            return;
        }
        const spinning = Date.now() - this.start - this.warningTime;
        if (spinning < 0) {
            return;
        }
        if (spinning > this.spinTime) {
            this.removeBody(this.bar);
            this.done = true;
            return;
        }
        if (!this.bar) {
            this.bar = this.addRect(canvasWidth / 2, canvasWidth / 2, LENGTH, THICKNESS);
        }
        Matter.Body.setAngle(this.bar, this.angleAt(spinning));
    }
    getWarnings() {
        if (Date.now() - this.start >= this.warningTime) {
            return [];
        }
        return [
            Obstacle.rectVertices(canvasWidth / 2, canvasWidth / 2, LENGTH, THICKNESS, this.startAngle)
        ];
    }
    isOver() {
        return this.done;
    }
}
module.exports = Propeller;
