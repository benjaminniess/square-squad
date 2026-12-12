"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const { canvasWidth } = require('../../config/main');
const helpers = require('../../helpers/helpers');
const Matter = require('matter-js');
const Obstacle = require('../obstacle');
const SIZE = 24;
const LIFETIME = 6000;
/**
 * Blocks chasing the closest alive player for a few seconds. A bit slower
 * than players: you can lose them, or lure them towards someone else.
 */
class Missile extends Obstacle {
    constructor(params = { slug: '' }) {
        params.slug = 'missile';
        super(params);
        this.init();
    }
    init() {
        const level = this.getLevel() * this.getSpeedMultiplicator();
        this.start = Date.now();
        this.lastLoop = this.start;
        this.speed = Math.min(90 + level * 3, 150);
        const count = level >= 24 ? 3 : level >= 12 ? 2 : 1;
        this.missiles = [];
        for (let i = 0; i < count; i++) {
            this.missiles.push({
                startsAt: i * 800,
                from: this.edgePoint(),
                body: null,
                done: false
            });
        }
    }
    // A random point just outside the screen
    edgePoint() {
        const along = helpers.getRandomInt(0, canvasWidth);
        switch (helpers.getRandomInt(0, 4)) {
            case 0:
                return { x: along, y: -SIZE };
            case 1:
                return { x: along, y: canvasWidth + SIZE };
            case 2:
                return { x: -SIZE, y: along };
            default:
                return { x: canvasWidth + SIZE, y: along };
        }
    }
    closestPlayer(position) {
        const game = this.getParams().game;
        if (!game) {
            return null;
        }
        const playersManager = game.getPlayersManager();
        const playersData = playersManager.getPlayersData();
        let closest = null;
        let closestDistance = Infinity;
        playersManager.getPlayersPhysicalData().forEach((body) => {
            const data = playersData[body.gamePlayerID];
            if (!data || !data.alive) {
                return;
            }
            const distance = Math.hypot(body.position.x - position.x, body.position.y - position.y);
            if (distance < closestDistance) {
                closest = body.position;
                closestDistance = distance;
            }
        });
        return closest;
    }
    loop() {
        const now = Date.now();
        const elapsed = now - this.start;
        const step = (this.speed * (now - this.lastLoop)) / 1000;
        this.lastLoop = now;
        this.missiles.forEach((missile) => {
            const time = elapsed - missile.startsAt;
            if (missile.done || time < 0) {
                return;
            }
            if (time > LIFETIME) {
                this.removeBody(missile.body);
                missile.done = true;
                return;
            }
            if (!missile.body) {
                missile.body = this.addRect(missile.from.x, missile.from.y, SIZE, SIZE);
                return;
            }
            const position = missile.body.position;
            const target = this.closestPlayer(position) || {
                x: canvasWidth / 2,
                y: canvasWidth / 2
            };
            const dx = target.x - position.x;
            const dy = target.y - position.y;
            const distance = Math.hypot(dx, dy);
            if (distance > 1) {
                const move = Math.min(step, distance);
                Matter.Body.setPosition(missile.body, {
                    x: position.x + (dx / distance) * move,
                    y: position.y + (dy / distance) * move
                });
            }
        });
    }
    isOver() {
        return this.missiles.every((missile) => missile.done);
    }
}
module.exports = Missile;
