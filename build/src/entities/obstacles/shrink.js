"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const { canvasWidth } = require('../../config/main');
const Matter = require('matter-js');
const Obstacle = require('../obstacle');
/**
 * The four edges of the screen close in, stay a moment, then move back
 */
class Shrink extends Obstacle {
    constructor(params = { slug: '' }) {
        params.slug = 'shrink';
        super(params);
        this.init();
    }
    init() {
        const level = this.getLevel() * this.getSpeedMultiplicator();
        this.start = Date.now();
        this.depth = Math.min(140 + level * 4, 230);
        this.warningTime = 900;
        this.closeTime = 1200;
        this.holdTime = 1500;
        this.openTime = 1000;
        this.walls = null;
        this.done = false;
    }
    /**
     * Centers and sizes of the 4 walls, when they are in by "inside" px
     */
    wallShapes(inside) {
        const d = this.depth;
        const w = canvasWidth;
        return [
            [w / 2, inside - d / 2, w, d],
            [w / 2, w - inside + d / 2, w, d],
            [inside - d / 2, w / 2, d, w],
            [w - inside + d / 2, w / 2, d, w]
        ];
    }
    // How far the walls are in, from 0 to depth
    insideAt(time) {
        const closing = time - this.warningTime;
        if (closing < this.closeTime) {
            return (this.depth * closing) / this.closeTime;
        }
        const opening = closing - this.closeTime - this.holdTime;
        if (opening < 0) {
            return this.depth;
        }
        return this.depth * (1 - opening / this.openTime);
    }
    loop() {
        if (this.done) {
            return;
        }
        const time = Date.now() - this.start;
        if (time < this.warningTime) {
            return;
        }
        if (time > this.warningTime + this.closeTime + this.holdTime + this.openTime) {
            this.walls.forEach((body) => this.removeBody(body));
            this.done = true;
            return;
        }
        const shapes = this.wallShapes(this.insideAt(time));
        if (!this.walls) {
            this.walls = shapes.map(([x, y, width, height]) => this.addRect(x, y, width, height));
            return;
        }
        this.walls.forEach((body, i) => {
            Matter.Body.setPosition(body, { x: shapes[i][0], y: shapes[i][1] });
        });
    }
    getWarnings() {
        if (Date.now() - this.start >= this.warningTime) {
            return [];
        }
        return this.wallShapes(this.depth).map(([x, y, width, height]) => Obstacle.rectVertices(x, y, width, height));
    }
    isOver() {
        return this.done;
    }
}
module.exports = Shrink;
