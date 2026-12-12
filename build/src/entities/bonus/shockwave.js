"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Bonus = require('../bonus');
const Matter = require('matter-js');
const RADIUS = 220;
const MAX_PUSH = 32;
/**
 * Pushes away every player close to the one who takes it, harder when closer
 */
class Shockwave extends Bonus {
    constructor(params) {
        super(params);
        this.imgX = 0;
        this.imgY = 400;
    }
    getDuration() {
        return 1000;
    }
    onTrigger() {
        return new Promise((resolve) => {
            let game = this.getGame();
            let playersManager = game.getPlayersManager();
            let playerID = this.getPlayerID();
            let origin = playersManager.getPlayerBody(playerID);
            if (origin) {
                let { x, y } = origin.position;
                game.addVisualEffect('shockwave', x, y, 600);
                playersManager.getPlayersPhysicalData().forEach((body) => {
                    if (body.gamePlayerID === playerID) {
                        return;
                    }
                    let dx = body.position.x - x;
                    let dy = body.position.y - y;
                    let distance = Math.sqrt(dx * dx + dy * dy);
                    if (distance >= RADIUS) {
                        return;
                    }
                    // Two squares on top of each other: push in a random direction
                    if (distance < 1) {
                        let angle = Math.random() * Math.PI * 2;
                        dx = Math.cos(angle);
                        dy = Math.sin(angle);
                        distance = 1;
                    }
                    let push = MAX_PUSH * (1 - distance / RADIUS);
                    Matter.Body.setVelocity(body, {
                        x: body.velocity.x + (dx / distance) * push,
                        y: body.velocity.y + (dy / distance) * push
                    });
                });
            }
            setTimeout(() => resolve(true), this.getDuration());
        });
    }
}
module.exports = Shockwave;
