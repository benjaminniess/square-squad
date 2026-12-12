"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const { canvasWidth, squareSize } = require('../config/main');
// Every bot looks the same: this color, plus robot eyes drawn by the front
const BOT_COLOR = '#5d6d7e';
// A player moves at about 180 px/s (measured in the physics engine)
const PLAYER_SPEED = 180;
/**
 * What changes with the difficulty:
 * - reaction: ms between two decisions
 * - mistake: chance to take a random direction instead of the best one
 * - lookahead: how far in the future (s) dangers are checked
 * - margin: px the bot wants between itself and a danger
 * - bonus: how much it goes for a bonus
 * - shove: chance per second to give a shoulder check to a player who is
 *   close (within shoveRadius px), with a short burst of speed (shoveBoost).
 *   Bots never chase anyone.
 * - weight: heavier squares push a bit harder (same speed)
 */
const LEVELS = {
    easy: {
        reaction: 220,
        mistake: 0.08,
        lookahead: [0.2, 0.35],
        margin: 15,
        bonus: 0,
        shove: 0,
        shoveRadius: 0,
        shoveBoost: 1,
        weight: 1
    },
    medium: {
        reaction: 150,
        mistake: 0.05,
        lookahead: [0.15, 0.35],
        margin: 25,
        bonus: 0.5,
        shove: 0.12,
        shoveRadius: 50,
        shoveBoost: 1.4,
        weight: 1.15
    },
    hard: {
        reaction: 90,
        mistake: 0.02,
        lookahead: [0.1, 0.25, 0.45],
        margin: 30,
        bonus: 0.7,
        shove: 0.6,
        shoveRadius: 75,
        shoveBoost: 1.8,
        weight: 1.5
    }
};
// A shoulder check lasts this long, then the bot waits before another one
const SHOVE_TIME = 350;
const SHOVE_COOLDOWN = 2500;
// 8 directions and "stay"
const DIRECTIONS = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
    { x: 0.7, y: 0.7 },
    { x: 0.7, y: -0.7 },
    { x: -0.7, y: 0.7 },
    { x: -0.7, y: -0.7 }
];
/**
 * Distance from a point to a polygon (0 inside)
 */
function distanceToPolygon(point, vertices) {
    let inside = false;
    let best = Infinity;
    for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
        const a = vertices[i];
        const b = vertices[j];
        if (a.y > point.y !== b.y > point.y &&
            point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) {
            inside = !inside;
        }
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const length = dx * dx + dy * dy;
        const t = length
            ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length))
            : 0;
        best = Math.min(best, Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy)));
    }
    return inside ? 0 : best;
}
/**
 * Bots of a game: their list, and their brain, called at every game loop
 */
class BotsManager {
    game;
    bots = [];
    constructor(game) {
        this.game = game;
    }
    static getLevels() {
        return Object.keys(LEVELS);
    }
    getBots() {
        return this.bots;
    }
    isBot(playerID) {
        return this.bots.some((bot) => bot.id === playerID);
    }
    /**
     * Sets how many bots play and how good they are
     */
    setBots(count, level) {
        const settings = LEVELS[level] ? level : 'medium';
        const playersManager = this.game.getPlayersManager();
        // Bots that are not needed anymore leave the game
        this.bots.slice(count).forEach((bot) => {
            playersManager.removePlayer(bot.id);
        });
        this.bots = [];
        for (let i = 1; i <= count; i++) {
            this.bots.push({
                id: 'bot-' + i,
                nickname: 'Bot ' + i,
                color: BOT_COLOR,
                level: settings,
                weight: LEVELS[settings].weight,
                nextDecision: 0,
                move: { x: 0, y: 0 },
                wander: null,
                shove: null,
                nextShove: 0
            });
        }
    }
    /**
     * Called at every game loop while playing
     */
    update(now = Date.now()) {
        if (this.bots.length === 0) {
            return;
        }
        const playersManager = this.game.getPlayersManager();
        let dangers = null;
        this.bots.forEach((bot) => {
            const data = playersManager.getPlayerData(bot.id);
            if (!data || !data.alive || now < bot.nextDecision) {
                return;
            }
            const body = playersManager.getPlayerBody(bot.id);
            if (!body) {
                return;
            }
            // Dangers are the same for every bot of this loop
            if (!dangers) {
                dangers = this.getDangers();
            }
            const settings = LEVELS[bot.level];
            bot.nextDecision = now + settings.reaction * (0.8 + Math.random() * 0.4);
            this.updateWander(bot, body.position, now);
            this.updateShove(bot, body.position, settings, dangers, now);
            bot.move =
                Math.random() < settings.mistake
                    ? DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)]
                    : this.bestMove(bot, body.position, settings, dangers);
            this.press(bot.id, bot.move);
        });
    }
    /**
     * Obstacle parts (with their speed) and warning areas, as polygons
     */
    getDangers() {
        const obstaclesManager = this.game.getObstaclesManager();
        const dangers = [];
        obstaclesManager.getObstacles().forEach((obstacle) => {
            obstacle.getBodies().forEach((body) => {
                dangers.push({
                    vertices: body.vertices.map((v) => ({ x: v.x, y: v.y })),
                    // px/s (velocity is per 60 fps engine step)
                    velocity: { x: body.velocity.x * 60, y: body.velocity.y * 60 },
                    bounds: body.bounds,
                    weight: 1
                });
            });
        });
        obstaclesManager.getObstaclesWarnings().forEach((vertices) => {
            dangers.push({
                vertices,
                velocity: { x: 0, y: 0 },
                bounds: null,
                weight: 0.9
            });
        });
        return dangers;
    }
    bestMove(bot, position, settings, dangers) {
        const goals = this.getGoals(bot, position, settings);
        const margin = settings.margin;
        let best = DIRECTIONS[0];
        let bestScore = -Infinity;
        DIRECTIONS.forEach((direction) => {
            let score = 0;
            settings.lookahead.forEach((time) => {
                const future = {
                    x: position.x + direction.x * PLAYER_SPEED * time,
                    y: position.y + direction.y * PLAYER_SPEED * time
                };
                score -= this.dangerAt(future, time, margin, dangers);
                // The edges of the screen are walls: do not get stuck there
                const edge = Math.min(future.x, future.y, canvasWidth - future.x, canvasWidth - future.y);
                if (edge < squareSize) {
                    score -= (squareSize - edge) * 2;
                }
            });
            // Progress towards the goals (bonus, a player to push, the center)
            const step = settings.lookahead[settings.lookahead.length - 1];
            const next = {
                x: position.x + direction.x * PLAYER_SPEED * step,
                y: position.y + direction.y * PLAYER_SPEED * step
            };
            goals.forEach((goal) => {
                const now = Math.hypot(goal.x - position.x, goal.y - position.y);
                const then = Math.hypot(goal.x - next.x, goal.y - next.y);
                score += (now - then) * goal.weight;
            });
            // Keep going the same way unless there is a reason to change: no
            // jerky moves
            if (direction === bot.move) {
                score += 3;
            }
            // Small random part: two bots in the same spot do not move alike
            score += Math.random() * 0.5;
            if (score > bestScore) {
                bestScore = score;
                best = direction;
            }
        });
        return best;
    }
    /**
     * How dangerous a spot will be in "time" seconds
     */
    dangerAt(point, time, margin, dangers) {
        let penalty = 0;
        const reach = squareSize / 2 + margin;
        dangers.forEach((danger) => {
            const shift = { x: danger.velocity.x * time, y: danger.velocity.y * time };
            // Far away: skip the exact computation
            if (danger.bounds &&
                (point.x < danger.bounds.min.x + shift.x - reach - 40 ||
                    point.x > danger.bounds.max.x + shift.x + reach + 40 ||
                    point.y < danger.bounds.min.y + shift.y - reach - 40 ||
                    point.y > danger.bounds.max.y + shift.y + reach + 40)) {
                return;
            }
            const moved = danger.vertices.map((v) => ({
                x: v.x + shift.x,
                y: v.y + shift.y
            }));
            const clearance = distanceToPolygon(point, moved) - squareSize / 2;
            if (clearance < 0) {
                penalty += 1000 * danger.weight;
            }
            else if (clearance < margin) {
                penalty += ((margin - clearance) * 6 * danger.weight * margin) / 30;
            }
        });
        return penalty;
    }
    /**
     * Strolls around: a random spot, from time to time a short pause
     */
    updateWander(bot, position, now) {
        const reached = bot.wander &&
            Math.hypot(bot.wander.x - position.x, bot.wander.y - position.y) < 40;
        if (bot.wander && !reached && now < bot.wander.until) {
            return;
        }
        const pause = Math.random() < 0.3;
        bot.wander = pause
            ? { x: position.x, y: position.y, until: now + 800 + Math.random() * 1200 }
            : {
                x: 120 + Math.random() * (canvasWidth - 240),
                y: 120 + Math.random() * (canvasWidth - 240),
                until: now + 2500 + Math.random() * 2500
            };
    }
    /**
     * Starts a shoulder check when another player happens to be close, the
     * bot is safe, and the dice say so. Ends it after a short while.
     */
    updateShove(bot, position, settings, dangers, now) {
        const playersManager = this.game.getPlayersManager();
        if (bot.shove && now > bot.shove.until) {
            bot.shove = null;
            playersManager.uptadePlayerSingleData(bot.id, 'boost', 1);
            bot.nextShove = now + SHOVE_COOLDOWN * (0.7 + Math.random() * 0.6);
        }
        if (bot.shove || settings.shove <= 0 || now < bot.nextShove) {
            return;
        }
        // Chance per second, turned into a chance for this decision
        const chance = 1 - Math.pow(1 - settings.shove, settings.reaction / 1000);
        if (Math.random() >= chance) {
            return;
        }
        const neighbour = this.closest(position, this.getOtherPlayers(bot.id));
        if (!neighbour ||
            Math.hypot(neighbour.x - position.x, neighbour.y - position.y) >
                settings.shoveRadius ||
            this.dangerAt(position, 0, settings.margin, dangers) > 0) {
            return;
        }
        bot.shove = { targetID: neighbour.id, until: now + SHOVE_TIME };
        playersManager.uptadePlayerSingleData(bot.id, 'boost', settings.shoveBoost);
    }
    /**
     * Where the bot would like to go, with how much it wants it
     */
    getGoals(bot, position, settings) {
        const goals = [];
        if (bot.shove) {
            const target = this.getOtherPlayers(bot.id).find((player) => player.id === bot.shove.targetID);
            if (target) {
                goals.push({ x: target.x, y: target.y, weight: 1.5, isShove: true });
                return goals;
            }
        }
        if (bot.wander) {
            goals.push({ x: bot.wander.x, y: bot.wander.y, weight: 0.3 });
        }
        if (settings.bonus > 0) {
            const bonus = this.closest(position, this.game
                .getBonusManager()
                .getActiveBonus()
                .map((b) => {
                const data = b.getData();
                return { x: data.x + data.width / 2, y: data.y + data.height / 2 };
            }));
            // Only a bonus around: nobody crosses the whole screen for one
            if (bonus && Math.hypot(bonus.x - position.x, bonus.y - position.y) < 280) {
                goals.push({ ...bonus, weight: settings.bonus });
            }
        }
        return goals;
    }
    /**
     * Every other alive player (humans and bots), with their position
     */
    getOtherPlayers(botID) {
        const playersManager = this.game.getPlayersManager();
        const playersData = playersManager.getPlayersData();
        return playersManager
            .getPlayersPhysicalData()
            .filter((body) => {
            const data = playersData[body.gamePlayerID];
            return body.gamePlayerID !== botID && data && data.alive;
        })
            .map((body) => ({
            id: body.gamePlayerID,
            x: body.position.x,
            y: body.position.y
        }));
    }
    closest(from, points) {
        let best = null;
        let bestDistance = Infinity;
        points.forEach((point) => {
            const distance = Math.hypot(point.x - from.x, point.y - from.y);
            if (distance < bestDistance) {
                best = point;
                bestDistance = distance;
            }
        });
        return best;
    }
    /**
     * Presses the arrows like a player would ("top" moves down on screen)
     */
    press(botID, move) {
        const playersManager = this.game.getPlayersManager();
        playersManager.updatePlayerButtonState(botID, 'right', move.x > 0);
        playersManager.updatePlayerButtonState(botID, 'left', move.x < 0);
        playersManager.updatePlayerButtonState(botID, 'top', move.y > 0);
        playersManager.updatePlayerButtonState(botID, 'down', move.y < 0);
    }
}
module.exports = BotsManager;
module.exports.LEVELS = LEVELS;
