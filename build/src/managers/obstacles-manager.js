"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const events_1 = __importDefault(require("events"));
const { canvasWidth } = require('../config/main');
const helpers = require('../helpers/helpers');
const Matter = require('matter-js');
const Composite = Matter.Composite;
const Press = require('../entities/obstacles/press');
const SimpleHole = require('../entities/obstacles/simple-hole');
const SpaceInvaders = require('../entities/obstacles/space-invaders');
const Ball = require('../entities/obstacles/ball');
const _ = require('lodash');
// Obstacle slugs the lobby can choose, in the order of their obstacleID
const ALL_TYPES = ['invaders', 'hole', 'press', 'balls'];
class ObstaclesManager {
    obstacles;
    level;
    game;
    compositeObj;
    eventEmitter;
    walls;
    startLevel = 1;
    types = [...ALL_TYPES];
    constructor(game) {
        this.obstacles = [];
        this.level = 0;
        this.game = game;
        this.compositeObj = Matter.Composite.create({ label: 'obstacles' });
        this.eventEmitter = new events_1.default();
        this.walls = Composite.create({ label: 'walls' });
        this.initWalls();
    }
    initWalls() {
        let commonProperties = {
            isStatic: true,
            collisionFilter: {
                category: 0x0010,
                mask: 0x1001
            },
            customType: 'wall'
        };
        Matter.Composite.add(this.walls, [
            // Top
            Matter.Bodies.rectangle(canvasWidth / 2, -5, canvasWidth, 10, commonProperties),
            // Left
            Matter.Bodies.rectangle(-5, canvasWidth / 2, 10, canvasWidth, commonProperties),
            // Right
            Matter.Bodies.rectangle(canvasWidth + 5, canvasWidth / 2, 10, canvasWidth, commonProperties),
            // Bottom
            Matter.Bodies.rectangle(canvasWidth / 2, canvasWidth + 5, canvasWidth, 10, commonProperties)
        ]);
    }
    getGame() {
        return this.game;
    }
    getComposite() {
        return this.compositeObj;
    }
    getWallsComposite() {
        return this.walls;
    }
    getObstacles() {
        return this.obstacles;
    }
    getComposites() {
        return Matter.Composite.allComposites(this.getComposite());
    }
    resetObstacles() {
        _.forEach(this.getComposites(), (obstacle) => {
            Matter.Composite.remove(this.getComposite(), obstacle, true);
        });
        this.level = 0;
        this.obstacles = [];
    }
    getObstaclesParts() {
        let parts = [];
        _.forEach(this.getObstacles(), (obstacle, key) => {
            parts = _.concat(parts, obstacle.getVertices());
        });
        return parts;
    }
    getStartLevel() {
        return this.startLevel;
    }
    getLevel() {
        return this.level;
    }
    getDynamicLevel() {
        return this.getLevel() + this.getStartLevel();
    }
    getEventEmmitter() {
        return this.eventEmitter;
    }
    getObstacleFromBodyID(bodyID) {
        let matchedObstacle = null;
        _.forEach(this.getObstacles(), (obstacle) => {
            _.forEach(obstacle.getBodies(), (body) => {
                if (body.id === bodyID) {
                    matchedObstacle = obstacle;
                }
            });
        });
        return matchedObstacle;
    }
    static getAllTypes() {
        return [...ALL_TYPES];
    }
    getTypes() {
        return this.types;
    }
    /**
     * Chooses which obstacles can appear. Unknown slugs are ignored, and an
     * empty list means all of them: a round needs obstacles to end
     */
    setTypes(types) {
        const chosen = ALL_TYPES.filter((slug) => types.includes(slug));
        this.types = chosen.length > 0 ? chosen : [...ALL_TYPES];
    }
    setStartLevel(level) {
        this.startLevel = level;
    }
    setLevel(level) {
        this.level = level;
    }
    initObstacle(params = {}) {
        let slug = this.types[helpers.getRandomInt(0, this.types.length)];
        let obstacleID = ALL_TYPES.indexOf(slug) + 1;
        if (params.obstacleID) {
            obstacleID = params.obstacleID;
        }
        params.level = this.getDynamicLevel();
        let newObstacle;
        switch (obstacleID) {
            case 1:
                newObstacle = new SpaceInvaders(params);
                break;
            case 2:
                newObstacle = new SimpleHole(params);
                break;
            case 3:
                newObstacle = new Press(params);
                break;
            case 4:
                if (typeof params.count === 'undefined') {
                    params.count = 4;
                }
                if (params.count > 0) {
                    newObstacle = new Ball(params);
                    params.count--;
                    params.obstacleID = obstacleID;
                    this.initObstacle(params);
                }
                else {
                    return;
                }
                break;
            default:
                break;
        }
        newObstacle
            .getEventEmmitter()
            .on('obstaclePartOver', (obstaclePart) => {
            Matter.Composite.remove(newObstacle.getComposite(), obstaclePart);
        });
        this.obstacles.push(newObstacle);
        Matter.Composite.add(this.getComposite(), newObstacle.getComposite());
    }
    updateObstacles() {
        _.forEach(this.getObstacles(), (obstacle, obstacleKey) => {
            obstacle.loop();
            if (obstacle.isOver()) {
                Matter.Composite.remove(this.getComposite(), obstacle.getComposite(), true);
                this.getEventEmmitter().emit('obstacleOver', {});
                delete this.obstacles[obstacleKey];
            }
        });
        this.obstacles = this.obstacles.filter(Boolean);
    }
}
module.exports = ObstaclesManager;
