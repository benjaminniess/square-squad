"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Matter = require('matter-js');
const Config = require('../config/main');
const _ = require('lodash');
class PlayersManager {
    compositeObj;
    playersData;
    playersMoves;
    game;
    speed;
    constructor(game) {
        this.compositeObj = Matter.Composite.create({ label: 'players' });
        this.playersData = {};
        this.playersMoves = {};
        this.game = game;
        this.speed = game.getSpeed();
    }
    getGame() {
        return this.game;
    }
    getComposite() {
        return this.compositeObj;
    }
    getPlayersData() {
        return this.playersData;
    }
    getPlayersPhysicalData() {
        return Matter.Composite.allBodies(this.compositeObj);
    }
    getPlayersMoves() {
        return this.playersMoves;
    }
    getPlayersMoveRequests() {
        let playersMovesRequests = {};
        let playersData = this.getPlayersData();
        _.forEach(this.getPlayersMoves(), (moves, playerID) => {
            let playerData = playersData[playerID];
            if (playerData.alive) {
                let playerMoveVector = { x: 0, y: 0 };
                if (moves.top) {
                    playerMoveVector.y = 1;
                }
                if (moves.right) {
                    playerMoveVector.x = 1;
                }
                if (moves.down) {
                    playerMoveVector.y = -1;
                }
                if (moves.left) {
                    playerMoveVector.x = -1;
                }
                if (playerMoveVector.x !== 0 && playerMoveVector.y !== 0) {
                    playerMoveVector.x = playerMoveVector.x * 0.7;
                    playerMoveVector.y = playerMoveVector.y * 0.7;
                }
                playersMovesRequests[playerID] = playerMoveVector;
            }
        });
        return playersMovesRequests;
    }
    getDefaultPlayerCollisionFilter() {
        return {
            category: 0x1000,
            mask: 0x1111
        };
    }
    processPlayersRequests() {
        let playersMoves = this.getPlayersMoveRequests();
        _.forEach(this.getPlayersPhysicalData(), (compositePlayer) => {
            let playerID = compositePlayer.gamePlayerID;
            if (playersMoves[playerID]) {
                let playerData = this.playersData[playerID];
                // Ice: the square slides (little friction) but pushes less, so its
                // top speed stays close to the normal one
                let onIce = this.hasEffect(playerID, 'ice');
                compositePlayer.frictionAir = onIce ? 0.05 : 0.25;
                // weight: heavier bots, boost: a bot's shoulder check
                let factor = playerData.speedMultiplicator *
                    (playerData.weight || 1) *
                    (playerData.boost || 1);
                if (onIce) {
                    factor *= 0.25;
                }
                if (this.hasEffect(playerID, 'heavy')) {
                    factor *= 0.5;
                }
                Matter.Body.applyForce(compositePlayer, compositePlayer.position, {
                    x: ((playersMoves[playerID].x * this.speed) / 1700) * factor,
                    y: ((playersMoves[playerID].y * this.speed) / 1700) * factor
                });
                playerData.x = compositePlayer.position.x;
                playerData.y = compositePlayer.position.y;
            }
        });
    }
    initPlayer(playerSession) {
        this.playersData[playerSession.id] = {
            x: -100,
            y: Config.canvasWidth / 2,
            nickname: playerSession.nickname,
            alive: true,
            speedMultiplicator: 1,
            score: 0,
            color: playerSession.color,
            bonus: null,
            bonusBlinking: false,
            catchable: true,
            isBot: !!playerSession.isBot,
            // Heavier squares push harder (hard bots), at the same speed
            weight: playerSession.weight || 1,
            // Effects put on the player by others (ice, heavy, fog): how many are
            // running, as two of the same can overlap
            effects: {}
        };
        this.resetPlayersPositions();
        this.resetTouches(playerSession.id);
    }
    /**
     * Puts an effect on a player for a given time
     */
    addEffect(playerID, effect, duration) {
        let playerData = this.playersData[playerID];
        if (!playerData || !playerData.alive) {
            return;
        }
        playerData.effects[effect] = (playerData.effects[effect] || 0) + 1;
        // Keep the object: if a new round starts meanwhile, the player gets a new
        // one with no effect and this timer only cleans the old one
        setTimeout(() => {
            playerData.effects[effect]--;
            if (playerData.effects[effect] <= 0) {
                delete playerData.effects[effect];
            }
        }, duration);
    }
    hasEffect(playerID, effect) {
        let playerData = this.playersData[playerID];
        return !!(playerData && playerData.effects && playerData.effects[effect]);
    }
    killPlayer(playerID) {
        if (!this.playersData[playerID]) {
            return;
        }
        this.playersData[playerID].alive = false;
    }
    addPoints(playerID, countPoints) {
        if (!this.playersData[playerID]) {
            return;
        }
        this.playersData[playerID].score += countPoints;
        if (this.playersData[playerID].score < 0) {
            this.playersData[playerID].score = 0;
        }
    }
    addPlayersPoints(countPoints = 1, aliveOnly = true) {
        _.forEach(this.playersData, (playerData, playerID) => {
            if (aliveOnly) {
                if (playerData.alive) {
                    this.addPoints(playerID, countPoints);
                }
            }
            else {
                this.addPoints(playerID, countPoints);
            }
        });
    }
    renewPlayers() {
        _.forEach(this.playersData, (moves, playerID) => {
            this.playersData[playerID].alive = true;
            this.resetTouches(playerID);
        });
    }
    resetPlayersPositions() {
        Matter.Composite.clear(this.compositeObj);
        let existingPlayers = _.size(this.playersData);
        let i = 0;
        let playerRequiredWidth = Config.squareSize * 1.3;
        _.forEach(_.shuffle(_.keys(this.playersData)), (playerID) => {
            let playerData = this.playersData[playerID];
            this.playersData[playerID].x =
                Config.canvasWidth / 2 +
                    i * playerRequiredWidth -
                    (playerRequiredWidth * existingPlayers) / 2;
            let body = Matter.Bodies.rectangle(playerData.x, playerData.y, Config.squareSize, Config.squareSize, {
                inertia: Infinity,
                restitution: 2,
                frictionAir: 0.25,
                density: 0.001 * (playerData.weight || 1),
                collisionFilter: this.getDefaultPlayerCollisionFilter()
            });
            Matter.Body.set(body, { gamePlayerID: playerID, customType: 'player' });
            Matter.Composite.add(this.compositeObj, body);
            i++;
        });
    }
    resetTouches(playerID) {
        this.playersMoves[playerID] = {
            up: false,
            down: false,
            left: false,
            right: false
        };
    }
    removePlayer(playerID) {
        delete this.playersData[playerID];
        delete this.playersMoves[playerID];
    }
    updatePlayerButtonState(playerID, button, state) {
        if (this.playersMoves[playerID]) {
            this.playersMoves[playerID][button] = state;
        }
    }
    getPlayerData(playerID) {
        return this.getPlayersData()[playerID];
    }
    getPlayerBody(playerID) {
        let body;
        _.forEach(this.getPlayersPhysicalData(), (playerBody) => {
            if (playerBody.gamePlayerID === playerID) {
                body = playerBody;
            }
        });
        return body;
    }
    setPlayerData(playerID, playerData) {
        this.playersData[playerID] = playerData;
    }
    uptadePlayerSingleData(playerID, property, value) {
        // Bonus timers can fire after the player left the game
        if (!this.playersData[playerID]) {
            return;
        }
        this.playersData[playerID][property] = value;
    }
    setPlayerBodyData(playerID, playerData) {
        let body = this.getPlayerBody(playerID);
        if (!body) {
            return;
        }
        Matter.Body.set(body, playerData);
    }
    countPlayers() {
        return _.size(this.playersData);
    }
    countHumans() {
        return _.filter(this.playersData, (data) => !data.isBot).length;
    }
    countAliveHumans() {
        return _.filter(this.playersData, (data) => !data.isBot && data.alive)
            .length;
    }
    countAlivePlayers() {
        let alive = 0;
        _.forEach(this.playersData, (playerData, playerID) => {
            if (playerData.alive) {
                alive++;
            }
        });
        return alive;
    }
}
module.exports = PlayersManager;
