"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MasterGame = void 0;
const { squareSize } = require('../config/main');
const BonusManager = require('../managers/bonus-manager');
const ObstaclesManager = require('../managers/obstacles-manager');
const PlayersManager = require('../managers/players-manager');
const BotsManager = require('../managers/bots-manager');
const Matter = require('matter-js');
const { EventEmitter } = require('events');
const _ = require('lodash');
const Engine = Matter.Engine;
const Bodies = Matter.Bodies;
const Composite = Matter.Composite;
class MasterGame {
    speed = 6;
    score = 0;
    duration = 30;
    playersData = {};
    playersMoves = {};
    status = 'waiting';
    type = 'countdown';
    room;
    ranking = [];
    lastRoundRanking = [];
    lastWinner = {};
    totalRounds = 3;
    bonusFrequency = 5;
    bonusTypes = BonusManager.getAllTypes();
    bonusManager;
    eventEmitter;
    slug = '';
    engine;
    runner;
    obstaclesManager;
    playersManager;
    botsManager;
    roundNumber = 3;
    timers = new Set();
    visualEffects = [];
    constructor(room) {
        if (!room) {
            throw new Error('Missing room');
        }
        this.room = room;
        this.bonusManager = new BonusManager(this);
        this.eventEmitter = new EventEmitter();
        this.initEngine();
    }
    initEngine() {
        this.engine = Engine.create();
        this.engine.world.gravity.y = 0;
        // Matter.Runner needs requestAnimationFrame (browser only) since
        // matter-js 0.20: step the engine ourselves at 60 fps on the server
        // Only while a round is running: idle rooms cost nothing
        const delta = 1000 / 60;
        this.runner = setInterval(() => {
            if (this.status === 'playing') {
                Engine.update(this.engine, delta);
            }
        }, delta);
        this.runner.unref();
        this.obstaclesManager = new ObstaclesManager(this);
        this.playersManager = new PlayersManager(this);
        this.botsManager = new BotsManager(this);
        Composite.add(this.engine.world, [
            this.getPlayersManager().getComposite(),
            this.getObstaclesManager().getComposite(),
            this.getObstaclesManager().getWallsComposite()
        ]);
    }
    getDebugMatterTree() {
        let worldComposites = Matter.Composite.allComposites(this.engine.world);
        let worldBodies = Matter.Composite.allBodies(this.engine.world);
        let tree = [
            {
                label: 'world',
                composites: _.size(worldComposites),
                bodies: _.size(worldBodies)
            }
        ];
        _.forEach(worldComposites, (composite) => {
            tree.push({
                label: composite.label,
                composites: _.size(Matter.Composite.allComposites(composite)),
                bodies: _.size(Matter.Composite.allBodies(composite))
            });
        });
        return tree;
    }
    getDebugBodies() {
        let debugBodies = [];
        if (process.env.MATTER_DEBUG && process.env.MATTER_DEBUG === 'true') {
            let worldBodies = Matter.Composite.allBodies(this.engine.world);
            _.forEach(worldBodies, (wb) => {
                _.forEach(wb.vertices, (vertice) => {
                    debugBodies.push({ x: vertice.x, y: vertice.y });
                });
            });
        }
        return debugBodies;
    }
    getEngine() {
        return this.engine;
    }
    getRoom() {
        return this.room;
    }
    getSlug() {
        return this.slug;
    }
    /**
     * waiting: waiting for players to join the lobby | game ended
     * starting: redirecting users to the play screen + launching the countdown
     * playing: game has started
     * end-round: atfer a round but some more rounds are coming
     *
     * @returns
     */
    getStatus() {
        return this.status;
    }
    getObstaclesManager() {
        return this.obstaclesManager;
    }
    getBonusManager() {
        return this.bonusManager;
    }
    getPlayersManager() {
        return this.playersManager;
    }
    getBotsManager() {
        return this.botsManager;
    }
    getEventEmmitter() {
        return this.eventEmitter;
    }
    getRoundNumber() {
        return this.roundNumber;
    }
    getTotalRounds() {
        return this.totalRounds;
    }
    getBonusFrequency() {
        return this.bonusFrequency;
    }
    getScore() {
        return this.score;
    }
    getSpeed() {
        return this.speed;
    }
    getDuration() {
        return this.duration;
    }
    getType() {
        return this.type;
    }
    getRanking() {
        return this.ranking;
    }
    getHighestScore() {
        let globalRanking = this.getRanking();
        if (globalRanking.length === 0) {
            return 0;
        }
        else {
            return globalRanking[0].score;
        }
    }
    getLastRoundRanking() {
        return this.lastRoundRanking;
    }
    getLastRoundWinner() {
        return this.getLastRoundRanking()[0];
    }
    getBasicData() {
        return {
            squareSize: squareSize
        };
    }
    initGame() {
        this.roundNumber = 0;
        this.initRound();
        this.resetRanking();
        this.resetLastRoundRanking();
        this.setStatus('starting');
        this.getEventEmmitter().emit('initGame');
    }
    initRound() {
        this.roundNumber++;
        this.score = 0;
        this.lastRoundRanking = [];
        this.getObstaclesManager().resetObstacles();
        this.getBonusManager().setFrequency(this.getBonusFrequency());
        this.getBonusManager().setTypes(this.getBonusTypes());
        this.getBonusManager().resetBonus();
        this.getEventEmmitter().emit('initRound');
    }
    setTotalRounds(roundsNumber) {
        this.totalRounds = roundsNumber;
    }
    setBonusFrequency(frequency) {
        this.bonusFrequency = frequency;
    }
    getBonusTypes() {
        return this.bonusTypes;
    }
    setBonusTypes(types) {
        this.bonusTypes = types;
    }
    increaseScore() {
        this.score++;
    }
    resetRanking() {
        this.ranking = [];
    }
    resetLastRoundRanking() {
        this.lastRoundRanking = [];
    }
    syncScores() {
        let playersData = this.getPlayersManager().getPlayersData();
        this.lastRoundRanking = [];
        _.forEach(playersData, (playerData, playerID) => {
            this.lastRoundRanking.push({
                playerID: playerID,
                score: playerData.score
            });
        });
        this.lastRoundRanking = _.orderBy(this.lastRoundRanking, ['score'], ['desc']);
    }
    saveRoundScores() {
        let lastRoundRanking = this.getLastRoundRanking();
        _.forEach(lastRoundRanking, (lastRoundResult) => {
            let index = _.findIndex(this.ranking, {
                playerID: lastRoundResult.playerID
            });
            if (index === -1) {
                this.ranking.push({
                    playerID: lastRoundResult.playerID,
                    score: lastRoundResult.score
                });
            }
            else {
                this.ranking[index].score += lastRoundResult.score;
            }
        });
        this.ranking = _.orderBy(this.ranking, ['score'], ['desc']);
    }
    setStatus(status) {
        this.status = status;
    }
    /**
     * Short animations drawn by the front (a shockwave ring...)
     */
    addVisualEffect(type, x, y, duration) {
        this.visualEffects.push({ type, x, y, start: Date.now(), duration });
    }
    /**
     * Running visual effects, with their progress from 0 to 1
     */
    getVisualEffects() {
        const now = Date.now();
        this.visualEffects = this.visualEffects.filter((effect) => now - effect.start < effect.duration);
        return this.visualEffects.map((effect) => ({
            type: effect.type,
            x: effect.x,
            y: effect.y,
            progress: (now - effect.start) / effect.duration
        }));
    }
    /**
     * Game timers (countdowns, end of round checks) are registered here so that
     * a new round or a deleted room can stop them
     */
    addTimer(timer) {
        this.timers.add(timer);
        return timer;
    }
    clearTimer(timer) {
        clearInterval(timer);
        this.timers.delete(timer);
    }
    clearTimers() {
        this.timers.forEach((timer) => clearInterval(timer));
        this.timers.clear();
    }
    /**
     * Stops everything that keeps the game alive, so that a deleted room can be
     * garbage collected
     */
    destroy() {
        this.clearTimers();
        clearInterval(this.runner);
        Matter.Events.off(this.engine);
        Matter.World.clear(this.engine.world, false);
        Engine.clear(this.engine);
        this.eventEmitter.removeAllListeners();
        this.obstaclesManager.getEventEmmitter().removeAllListeners();
        this.status = 'destroyed';
    }
    // Required method
    refreshData() { }
}
exports.MasterGame = MasterGame;
module.exports = MasterGame;
