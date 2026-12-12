"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const { canvasWidth } = require('../../config/main');
const helpers = require('../../helpers/helpers');
const Matter = require('matter-js');
const Obstacle = require('../obstacle');
const SEGMENTS = 12;
const SIZE = 26;
const SPACING = 28;
/**
 * A chain of blocks winding across the screen along a wave
 */
class Snake extends Obstacle {
    constructor(params = { slug: '' }) {
        params.slug = 'snake';
        super(params);
        this.init();
    }
    init() {
        const level = this.getLevel() * this.getSpeedMultiplicator();
        this.start = Date.now();
        this.speed = Math.min(120 + level * 8, 320);
        // 0: left to right, 1: right to left, 2: top to bottom, 3: bottom to top
        this.direction = helpers.getRandomInt(0, 4);
        this.center = helpers.getRandomInt(220, canvasWidth - 220);
        this.amplitude = helpers.getRandomInt(120, 200);
        this.waveLength = helpers.getRandomInt(320, 480);
        this.phase = Math.random() * Math.PI * 2;
        this.tailAlong = -Infinity;
        this.segments = this.segmentPositions(0).map(({ x, y }) => this.addRect(x, y, SIZE, SIZE));
    }
    /**
     * Segments positions once the head travelled the given distance. They are
     * spaced along the curve (not along the screen) so that the chain has no
     * gap in the bends.
     */
    segmentPositions(travelled) {
        let along = -SIZE + travelled;
        let previous = this.pointAt(along);
        const positions = [previous];
        let distance = 0;
        while (positions.length < SEGMENTS) {
            along -= 1;
            const point = this.pointAt(along);
            distance += Math.hypot(point.x - previous.x, point.y - previous.y);
            previous = point;
            if (distance >= SPACING) {
                positions.push(point);
                distance = 0;
            }
        }
        this.tailAlong = along;
        return positions;
    }
    /**
     * A point of the wave, "along" px from where the snake comes in
     */
    pointAt(along) {
        const across = this.center +
            this.amplitude *
                Math.sin((along / this.waveLength) * Math.PI * 2 + this.phase);
        switch (this.direction) {
            case 1:
                return { x: canvasWidth - along, y: across };
            case 2:
                return { x: across, y: along };
            case 3:
                return { x: across, y: canvasWidth - along };
            default:
                return { x: along, y: across };
        }
    }
    getTravelled() {
        return ((Date.now() - this.start) / 1000) * this.speed;
    }
    loop() {
        if (this.segments.length === 0) {
            return;
        }
        const positions = this.segmentPositions(this.getTravelled());
        this.segments.forEach((body, i) => {
            Matter.Body.setPosition(body, positions[i]);
        });
        // The tail left the screen
        if (this.tailAlong > canvasWidth + SIZE * 2) {
            this.segments.forEach((body) => this.removeBody(body));
            this.segments = [];
        }
    }
}
module.exports = Snake;
