"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const { canvasWidth } = require('../../config/main');
const helpers = require('../../helpers/helpers');
const Matter = require('matter-js');
const Obstacle = require('../obstacle');
const DROP = 14;
/**
 * Small blocks pouring down at random places for a few seconds
 */
class Rain extends Obstacle {
    constructor(params = { slug: '' }) {
        params.slug = 'rain';
        super(params);
        this.init();
    }
    init() {
        const level = this.getLevel() * this.getSpeedMultiplicator();
        this.start = Date.now();
        this.duration = 4000;
        this.total = Math.min(20 + level * 2, 70);
        this.spawned = 0;
        this.fallSpeed = 2 + level / 6;
    }
    loop() {
        // Drops come regularly during the whole duration
        const elapsed = Date.now() - this.start;
        const due = Math.min(this.total, Math.floor((elapsed / this.duration) * this.total) + 1);
        while (this.spawned < due) {
            const body = this.addRect(helpers.getRandomInt(DROP, canvasWidth - DROP), -DROP, DROP, DROP);
            Matter.Body.setVelocity(body, {
                x: 0,
                y: this.fallSpeed * (0.8 + Math.random() * 0.5)
            });
            this.spawned++;
        }
        this.getBodies().forEach((body) => {
            if (body.position.y > canvasWidth + DROP) {
                this.removeBody(body);
            }
        });
    }
    isOver() {
        return this.spawned >= this.total && this.getBodies().length === 0;
    }
}
module.exports = Rain;
