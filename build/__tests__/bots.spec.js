"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Matter = require('matter-js');
const PanicAttack = require('../src/games/panic-attack');
const BotsManager = require('../src/managers/bots-manager');
const room_1 = require("../src/entities/room");
function newGame() {
    return new PanicAttack({ refreshPlayers: () => [] });
}
function addBots(game, count, level) {
    game.getBotsManager().setBots(count, level);
    game.getBotsManager().getBots().forEach((bot) => game.getPlayersManager().initPlayer({
        id: bot.id,
        nickname: bot.nickname,
        color: bot.color,
        isBot: true,
        weight: bot.weight
    }));
}
describe('Bots list', () => {
    it('creates named bots with the same color', () => {
        const game = newGame();
        game.getBotsManager().setBots(3, 'hard');
        const bots = game.getBotsManager().getBots();
        expect(bots.map((bot) => bot.nickname)).toEqual(['Bot 1', 'Bot 2', 'Bot 3']);
        expect(new Set(bots.map((bot) => bot.color)).size).toBe(1);
        expect(bots[0].level).toBe('hard');
        game.destroy();
    });
    it('falls back to medium for an unknown level', () => {
        const game = newGame();
        game.getBotsManager().setBots(1, 'godlike');
        expect(game.getBotsManager().getBots()[0].level).toBe('medium');
        game.destroy();
    });
    it('removes the bots that are not needed anymore from the game', () => {
        const game = newGame();
        addBots(game, 3, 'easy');
        game.getBotsManager().setBots(1, 'easy');
        expect(game.getPlayersManager().getPlayerData('bot-1')).toBeDefined();
        expect(game.getPlayersManager().getPlayerData('bot-3')).toBeUndefined();
        game.destroy();
    });
    it('makes harder bots a bit heavier, to push harder', () => {
        const game = newGame();
        addBots(game, 1, 'hard');
        const hard = game.getPlayersManager().getPlayerBody('bot-1').mass;
        game.getBotsManager().setBots(0, 'easy');
        addBots(game, 1, 'easy');
        const easy = game.getPlayersManager().getPlayerBody('bot-1').mass;
        expect(hard).toBeGreaterThan(easy * 1.2);
        game.destroy();
    });
});
describe('Bots in the room', () => {
    it('lists the bots with the players, flagged as bots', () => {
        const io = {
            sockets: { adapter: { rooms: { get: () => new Set() } } },
            in: () => ({ emit: () => { } })
        };
        const room = new room_1.Room('bots', 'Bots', io);
        room.getGame().getBotsManager().setBots(2, 'medium');
        const sessions = room.refreshPlayers();
        expect(sessions).toHaveLength(2);
        sessions.forEach((session) => expect(session.isBot).toBe(true));
        expect(room.getGame().getPlayersManager().countPlayers()).toBe(2);
        expect(room.getGame().getPlayersManager().countHumans()).toBe(0);
        room.getGame().destroy();
    });
});
describe('Bots brain', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });
    afterEach(() => {
        jest.useRealTimers();
    });
    function oneBotGame(level) {
        const game = newGame();
        addBots(game, 1, level);
        const body = game.getPlayersManager().getPlayerBody('bot-1');
        Matter.Body.setPosition(body, { x: 350, y: 350 });
        return { game, body };
    }
    it('moves away from an obstacle coming at it', () => {
        const { game, body } = oneBotGame('hard');
        const obstacle = {
            getBodies: () => [
                Matter.Bodies.rectangle(290, 350, 40, 200, { isSensor: true })
            ],
            getWarnings: () => []
        };
        Matter.Body.setVelocity(obstacle.getBodies()[0], { x: 0, y: 0 });
        game.getObstaclesManager().getObstacles().push(obstacle);
        game.getBotsManager().update();
        expect(game.getBotsManager().getBots()[0].move.x).toBeGreaterThan(0);
        game.destroy();
    });
    it('stays away from a warning area', () => {
        const { game } = oneBotGame('hard');
        const Obstacle = require('../src/entities/obstacle');
        game.getObstaclesManager().getObstacles().push({
            getBodies: () => [],
            getWarnings: () => [Obstacle.rectVertices(350, 330, 700, 40)]
        });
        game.getBotsManager().update();
        expect(game.getBotsManager().getBots()[0].move.y).toBeGreaterThan(0);
        game.destroy();
    });
    function addHuman(game, x, y) {
        const playersManager = game.getPlayersManager();
        playersManager.initPlayer({ id: 'human', nickname: 'H', color: '#f00' });
        // initPlayer moved everyone: put them back
        Matter.Body.setPosition(playersManager.getPlayerBody('bot-1'), {
            x: 350,
            y: 350
        });
        Matter.Body.setPosition(playersManager.getPlayerBody('human'), { x, y });
    }
    // Many decisions in a row, to give the dice a chance
    function decide(game, times) {
        const bot = game.getBotsManager().getBots()[0];
        let shoves = 0;
        for (let i = 0; i < times; i++) {
            bot.nextDecision = 0;
            bot.nextShove = 0;
            bot.shove = null;
            game.getBotsManager().update(i * 1000);
            if (bot.shove) {
                shoves++;
            }
        }
        return shoves;
    }
    it('never chases a player who is far away', () => {
        const { game } = oneBotGame('hard');
        addHuman(game, 650, 650);
        expect(decide(game, 200)).toBe(0);
        game.destroy();
    });
    it('gives shoulder checks to a close player when hard', () => {
        const { game } = oneBotGame('hard');
        addHuman(game, 400, 350);
        const shoves = decide(game, 200);
        expect(shoves).toBeGreaterThan(0);
        expect(game.getBotsManager().getBots()[0].shove).toBeDefined();
        game.destroy();
    });
    it('never gives shoulder checks when easy', () => {
        const { game } = oneBotGame('easy');
        addHuman(game, 400, 350);
        expect(decide(game, 200)).toBe(0);
        game.destroy();
    });
    it('gives fewer shoulder checks when medium than when hard', () => {
        const counts = {};
        for (const level of ['medium', 'hard']) {
            const { game } = oneBotGame(level);
            addHuman(game, 390, 350);
            counts[level] = decide(game, 400);
            game.destroy();
        }
        expect(counts.medium).toBeGreaterThan(0);
        expect(counts.medium).toBeLessThan(counts.hard);
    });
    it('rushes towards the player during a shoulder check', () => {
        const { game } = oneBotGame('hard');
        addHuman(game, 400, 350);
        const bot = game.getBotsManager().getBots()[0];
        bot.shove = { targetID: 'human', until: Infinity };
        game.getPlayersManager().uptadePlayerSingleData('bot-1', 'boost', 1.8);
        bot.nextDecision = 0;
        game.getBotsManager().update(0);
        expect(bot.move.x).toBeGreaterThan(0);
        expect(game.getPlayersManager().getPlayerData('bot-1').boost).toBe(1.8);
        game.destroy();
    });
    it('presses the arrows of its move', () => {
        const game = newGame();
        addBots(game, 1, 'easy');
        game.getBotsManager().press('bot-1', { x: 1, y: -1 });
        expect(game.getPlayersManager().getPlayersMoves()['bot-1']).toMatchObject({
            right: true,
            left: false,
            top: false,
            down: true
        });
        game.destroy();
    });
    it('has three levels', () => {
        expect(BotsManager.getLevels()).toEqual(['easy', 'medium', 'hard']);
    });
});
