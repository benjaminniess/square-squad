"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const PanicAttack = require('../../src/games/panic-attack');
const BonusManager = require('../../src/managers/bonus-manager');
const Ice = require('../../src/entities/bonus/ice');
const Heavy = require('../../src/entities/bonus/heavy');
const Fog = require('../../src/entities/bonus/fog');
const Shockwave = require('../../src/entities/bonus/shockwave');
const Mystery = require('../../src/entities/bonus/mystery');
const registry = require('../../src/entities/bonus/registry');
const fakeRoom = { refreshPlayers: () => [] };
function newGame() {
    const game = new PanicAttack(fakeRoom);
    const playersManager = game.getPlayersManager();
    playersManager.initPlayer({ id: 'p1', nickname: 'One', color: '#f00' });
    playersManager.initPlayer({ id: 'p2', nickname: 'Two', color: '#0f0' });
    playersManager.initPlayer({ id: 'p3', nickname: 'Three', color: '#00f' });
    return game;
}
afterEach(() => {
    jest.useRealTimers();
});
describe.each([
    ['ice', Ice],
    ['heavy', Heavy],
    ['fog', Fog]
])('%s bonus', (effect, BonusClass) => {
    it('puts the effect on every other player for 4 seconds', () => {
        jest.useFakeTimers();
        const game = newGame();
        const playersManager = game.getPlayersManager();
        const bonus = new BonusClass({ game });
        bonus.trigger('p1');
        expect(playersManager.hasEffect('p1', effect)).toBe(false);
        expect(playersManager.hasEffect('p2', effect)).toBe(true);
        expect(playersManager.hasEffect('p3', effect)).toBe(true);
        jest.advanceTimersByTime(4000);
        expect(playersManager.hasEffect('p2', effect)).toBe(false);
        game.destroy();
    });
    it('has its own tile in the sprite', () => {
        const data = new BonusClass({ game: newGame() }).getData();
        expect(data.imgY).toBe(300);
    });
});
describe('Effects in the players manager', () => {
    it('keeps an effect until the last of two overlapping ones ends', () => {
        jest.useFakeTimers();
        const game = newGame();
        const playersManager = game.getPlayersManager();
        playersManager.addEffect('p2', 'ice', 4000);
        jest.advanceTimersByTime(2000);
        playersManager.addEffect('p2', 'ice', 4000);
        jest.advanceTimersByTime(2000);
        expect(playersManager.hasEffect('p2', 'ice')).toBe(true);
        jest.advanceTimersByTime(2000);
        expect(playersManager.hasEffect('p2', 'ice')).toBe(false);
        game.destroy();
    });
    it('ignores players who are gone or dead', () => {
        const game = newGame();
        const playersManager = game.getPlayersManager();
        playersManager.killPlayer('p2');
        playersManager.addEffect('p2', 'fog', 4000);
        playersManager.addEffect('nobody', 'fog', 4000);
        expect(playersManager.hasEffect('p2', 'fog')).toBe(false);
        expect(playersManager.hasEffect('nobody', 'fog')).toBe(false);
        game.destroy();
    });
    it('slows down heavy players and makes players on ice slide', () => {
        const game = newGame();
        const playersManager = game.getPlayersManager();
        playersManager.updatePlayerButtonState('p1', 'right', true);
        playersManager.updatePlayerButtonState('p2', 'right', true);
        playersManager.updatePlayerButtonState('p3', 'right', true);
        playersManager.addEffect('p2', 'heavy', 4000);
        playersManager.addEffect('p3', 'ice', 4000);
        playersManager.processPlayersRequests();
        const force = (id) => playersManager.getPlayerBody(id).force.x;
        expect(force('p2')).toBeCloseTo(force('p1') / 2);
        expect(force('p3')).toBeCloseTo(force('p1') / 4);
        expect(playersManager.getPlayerBody('p3').frictionAir).toBe(0.05);
        expect(playersManager.getPlayerBody('p1').frictionAir).toBe(0.25);
        game.destroy();
    });
});
describe('Shockwave bonus', () => {
    it('pushes away close players only, and shows a ring', () => {
        const Matter = require('matter-js');
        const game = newGame();
        const playersManager = game.getPlayersManager();
        Matter.Body.setPosition(playersManager.getPlayerBody('p1'), { x: 300, y: 300 });
        Matter.Body.setPosition(playersManager.getPlayerBody('p2'), { x: 350, y: 300 });
        Matter.Body.setPosition(playersManager.getPlayerBody('p3'), { x: 650, y: 300 });
        ['p1', 'p2', 'p3'].forEach((id) => Matter.Body.setVelocity(playersManager.getPlayerBody(id), { x: 0, y: 0 }));
        new Shockwave({ game }).trigger('p1');
        expect(playersManager.getPlayerBody('p2').velocity.x).toBeGreaterThan(10);
        expect(playersManager.getPlayerBody('p3').velocity.x).toBe(0);
        expect(playersManager.getPlayerBody('p1').velocity.x).toBe(0);
        expect(game.getVisualEffects()).toEqual([
            expect.objectContaining({ type: 'shockwave', x: 300, y: 300 })
        ]);
        game.destroy();
    });
});
describe('Mystery bonus', () => {
    it('shows a question mark, then the icon of the bonus it became', () => {
        const game = newGame();
        const mystery = new Mystery({ game });
        expect(mystery.getData()).toMatchObject({ imgX: 100, imgY: 400 });
        jest.spyOn(Mystery, 'pickBonus').mockReturnValue(Heavy);
        mystery.trigger('p1');
        expect(mystery.isTriggered()).toBe(true);
        expect(mystery.getData()).toMatchObject({ imgX: 100, imgY: 300 });
        expect(game.getPlayersManager().hasEffect('p2', 'heavy')).toBe(true);
        jest.restoreAllMocks();
        game.destroy();
    });
    it('only picks real bonus from the registry', () => {
        const classes = registry.map((entry) => entry.bonus);
        for (let i = 0; i < 50; i++) {
            expect(classes).toContain(Mystery.pickBonus());
        }
    });
});
describe('Bonus manager', () => {
    it('creates bonus from the registry or mystery boxes', () => {
        const game = newGame();
        const manager = new BonusManager(game);
        const classes = [...registry.map((entry) => entry.bonus), Mystery];
        for (let i = 0; i < 50; i++) {
            manager.initBonus();
        }
        expect(manager.getBonus()).toHaveLength(50);
        manager.getBonus().forEach((bonus) => {
            expect(classes).toContain(bonus.constructor);
        });
        game.destroy();
    });
});
describe('Choosing the bonus of a game', () => {
    const Speed = require('../../src/entities/bonus/speed');
    it('only creates the chosen bonus', () => {
        const game = newGame();
        const manager = new BonusManager(game);
        manager.setTypes(['ice', 'fog', 'unknown']);
        expect(manager.getTypes()).toEqual(['ice', 'fog']);
        for (let i = 0; i < 50; i++) {
            manager.initBonus();
        }
        manager.getBonus().forEach((bonus) => {
            expect([Ice, Fog]).toContain(bonus.constructor);
        });
        game.destroy();
    });
    it('creates no bonus when none is chosen', () => {
        const game = newGame();
        const manager = new BonusManager(game);
        manager.setTypes([]);
        manager.initBonus();
        manager.maybeInitBonus();
        expect(manager.getBonus()).toHaveLength(0);
        game.destroy();
    });
    it('only creates mystery boxes when it is the only one chosen', () => {
        const game = newGame();
        const manager = new BonusManager(game);
        manager.setTypes(['mystery']);
        for (let i = 0; i < 20; i++) {
            manager.initBonus();
        }
        manager.getBonus().forEach((bonus) => {
            expect(bonus).toBeInstanceOf(Mystery);
        });
        game.destroy();
    });
    it('turns a mystery box into one of the chosen bonus', () => {
        const game = newGame();
        game.getBonusManager().setTypes(['speed', 'mystery']);
        for (let i = 0; i < 20; i++) {
            const mystery = new Mystery({ game });
            mystery.trigger('p1');
            expect(mystery.realBonus).toBeInstanceOf(Speed);
        }
        game.destroy();
    });
    it('applies the types chosen for the game at each round', () => {
        const game = newGame();
        game.setBonusTypes(['heavy']);
        game.initGame();
        expect(game.getBonusManager().getTypes()).toEqual(['heavy']);
        game.destroy();
    });
});
