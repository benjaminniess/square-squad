"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Matter = require('matter-js');
const Composite = Matter.Composite;
const _ = require('lodash');
const events_1 = __importDefault(require("events"));
class Obstacle {
    level = 1;
    speedMultiplicator = 1;
    bodies = [];
    params;
    eventEmitter;
    compositeObj;
    constructor(params) {
        this.level = params.level ? params.level : 1;
        this.speedMultiplicator = params.speedMultiplicator
            ? params.speedMultiplicator
            : 1;
        this.params = params;
        this.eventEmitter = new events_1.default();
        this.compositeObj = Matter.Composite.create({ label: this.getSlug() });
    }
    getParams() {
        return this.params;
    }
    getSlug() {
        return this.getParams().slug;
    }
    getBodies() {
        return Composite.allBodies(this.getComposite());
    }
    getVertices() {
        let vertices = [];
        _.forEach(this.getBodies(), (matterBody) => {
            let bodyVertices = [];
            _.forEach(matterBody.vertices, (vertice) => {
                bodyVertices.push({ x: vertice.x, y: vertice.y });
            });
            vertices.push(bodyVertices);
        });
        return vertices;
    }
    getEventEmmitter() {
        return this.eventEmitter;
    }
    getComposite() {
        return this.compositeObj;
    }
    getLevel() {
        return this.level;
    }
    getSpeedMultiplicator() {
        return this.speedMultiplicator;
    }
    isOver() {
        return _.size(this.getBodies()) === 0;
    }
    /**
     * Adds a deadly block (a sensor: it kills players but pushes nothing)
     */
    addRect(x, y, width, height, extra = {}) {
        let body = Matter.Bodies.rectangle(x, y, width, height, {
            frictionAir: 0,
            collisionFilter: { group: 2 },
            isSensor: true
        });
        Matter.Body.set(body, {
            customType: 'obstacle',
            customSubType: this.getSlug(),
            ...extra
        });
        Matter.Composite.add(this.getComposite(), body);
        return body;
    }
    removeBody(body) {
        Matter.Composite.remove(this.getComposite(), body);
    }
    /**
     * Corners of a rectangle centered on x, y, optionally turned by angle
     */
    static rectVertices(x, y, width, height, angle = 0) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        return [
            [-width / 2, -height / 2],
            [width / 2, -height / 2],
            [width / 2, height / 2],
            [-width / 2, height / 2]
        ].map(([dx, dy]) => ({
            x: x + dx * cos - dy * sin,
            y: y + dx * sin + dy * cos
        }));
    }
    /**
     * Shapes drawn as a warning, where the obstacle is about to become deadly
     */
    getWarnings() {
        return [];
    }
    loop() { }
    onCollisionStart(obstaclePart, bodyB) { }
    onCollisionEnd(obstaclePart, bodyB) { }
}
module.exports = Obstacle;
