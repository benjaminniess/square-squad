"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Matter = require('matter-js');
const Laser = require('../../src/entities/obstacles/laser');
const Snake = require('../../src/entities/obstacles/snake');
const Floor = require('../../src/entities/obstacles/floor');
const Propeller = require('../../src/entities/obstacles/propeller');
const Missile = require('../../src/entities/obstacles/missile');
const Rain = require('../../src/entities/obstacles/rain');
const Shrink = require('../../src/entities/obstacles/shrink');
const PanicAttack = require('../../src/games/panic-attack');
beforeEach(() => {
    jest.useFakeTimers();
});
afterEach(() => {
    jest.useRealTimers();
});
// Runs the obstacle loop like the game does (every 10 ms)
function run(obstacle, ms) {
    for (let t = 0; t < ms; t += 10) {
        jest.advanceTimersByTime(10);
        obstacle.loop();
    }
}
describe('Laser obstacle', () => {
    it('warns first, then burns, then ends', () => {
        const laser = new Laser({ level: 1 });
        expect(laser.getBodies()).toHaveLength(0);
        expect(laser.getWarnings().length).toBeGreaterThan(0);
        expect(laser.isOver()).toBe(false);
        run(laser, laser.warningTime + 50);
        expect(laser.getBodies().length).toBeGreaterThan(0);
        run(laser, 20000);
        expect(laser.getBodies()).toHaveLength(0);
        expect(laser.isOver()).toBe(true);
    });
});
describe('Trap floor obstacle', () => {
    it('never covers every tile, and ends after 3 waves', () => {
        const floor = new Floor({ level: 100 });
        floor.waves.forEach((wave) => {
            expect(wave.tiles.length).toBeLessThan(25);
        });
        run(floor, floor.warningTime + 50);
        expect(floor.getBodies()).toHaveLength(floor.waves[0].tiles.length);
        run(floor, 20000);
        expect(floor.isOver()).toBe(true);
    });
});
describe('Rain obstacle', () => {
    it('pours drops, then ends once they all fell', () => {
        const rain = new Rain({ level: 5 });
        rain.loop();
        expect(rain.getBodies().length).toBeGreaterThan(0);
        expect(rain.isOver()).toBe(false);
        // Drops only fall when the engine moves them: move them by hand
        for (let i = 0; i < 2000 && !rain.isOver(); i++) {
            jest.advanceTimersByTime(10);
            rain.loop();
            rain.getBodies().forEach((body) => Matter.Body.setPosition(body, {
                x: body.position.x,
                y: body.position.y + body.velocity.y
            }));
        }
        expect(rain.spawned).toBe(rain.total);
        expect(rain.isOver()).toBe(true);
    });
});
describe('Snake obstacle', () => {
    it('moves its segments and ends once out of the screen', () => {
        const snake = new Snake({ level: 5 });
        const head = snake.segments[0];
        const before = { ...head.position };
        run(snake, 500);
        expect(head.position).not.toEqual(before);
        run(snake, 30000);
        expect(snake.isOver()).toBe(true);
    });
});
describe('Propeller obstacle', () => {
    it('warns, spins faster and faster, then ends', () => {
        const propeller = new Propeller({ level: 5 });
        expect(propeller.getWarnings()).toHaveLength(1);
        run(propeller, propeller.warningTime + 1000);
        const bar = propeller.bar;
        const angle1 = bar.angle;
        run(propeller, 1000);
        const firstTurn = Math.abs(bar.angle - angle1);
        run(propeller, 3000);
        const angle2 = bar.angle;
        run(propeller, 1000);
        expect(Math.abs(bar.angle - angle2)).toBeGreaterThan(firstTurn);
        run(propeller, 5000);
        expect(propeller.isOver()).toBe(true);
        expect(propeller.getBodies()).toHaveLength(0);
    });
});
describe('Missile obstacle', () => {
    it('chases the closest alive player, then ends', () => {
        const game = new PanicAttack({ refreshPlayers: () => [] });
        const playersManager = game.getPlayersManager();
        playersManager.initPlayer({ id: 'p1', nickname: 'One', color: '#f00' });
        const player = playersManager.getPlayerBody('p1');
        Matter.Body.setPosition(player, { x: 350, y: 350 });
        const missile = new Missile({ level: 1, game });
        run(missile, 20);
        const body = missile.missiles[0].body;
        const distance = () => Math.hypot(body.position.x - 350, body.position.y - 350);
        const before = distance();
        run(missile, 1000);
        expect(distance()).toBeLessThan(before - 50);
        run(missile, 10000);
        expect(missile.isOver()).toBe(true);
        game.destroy();
    });
});
describe('Shrink obstacle', () => {
    it('warns, closes in, then opens back and ends', () => {
        const shrink = new Shrink({ level: 1 });
        expect(shrink.getWarnings()).toHaveLength(4);
        run(shrink, shrink.warningTime + shrink.closeTime + 100);
        const top = shrink.walls[0];
        // The bottom edge of the top wall is "depth" px inside the screen
        expect(top.bounds.max.y).toBeCloseTo(shrink.depth, 0);
        run(shrink, 10000);
        expect(shrink.isOver()).toBe(true);
        expect(shrink.getBodies()).toHaveLength(0);
    });
});
