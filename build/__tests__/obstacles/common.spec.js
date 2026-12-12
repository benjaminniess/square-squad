"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * A generic tests group for all obstacles (extending from Obstacle class)
 */
const Press = require('../../src/entities/obstacles/press');
const Ball = require('../../src/entities/obstacles/ball');
const SimpleHole = require('../../src/entities/obstacles/simple-hole');
const SpaceInvaders = require('../../src/entities/obstacles/space-invaders');
const Laser = require('../../src/entities/obstacles/laser');
const Snake = require('../../src/entities/obstacles/snake');
const Floor = require('../../src/entities/obstacles/floor');
const Propeller = require('../../src/entities/obstacles/propeller');
const Missile = require('../../src/entities/obstacles/missile');
const Rain = require('../../src/entities/obstacles/rain');
const Shrink = require('../../src/entities/obstacles/shrink');
const obstaclesTypes = [
    {
        name: 'Press',
        obj: Press,
        slug: 'press'
    },
    {
        name: 'Ball',
        obj: Ball,
        slug: 'ball'
    },
    {
        name: 'Simple hole',
        obj: SimpleHole,
        slug: 'simple-hole'
    },
    {
        name: 'Space invaders',
        obj: SpaceInvaders,
        slug: 'space-invader'
    },
    { name: 'Laser', obj: Laser, slug: 'laser' },
    { name: 'Snake', obj: Snake, slug: 'snake' },
    { name: 'Floor', obj: Floor, slug: 'floor' },
    { name: 'Propeller', obj: Propeller, slug: 'propeller' },
    { name: 'Missile', obj: Missile, slug: 'missile' },
    { name: 'Rain', obj: Rain, slug: 'rain' },
    { name: 'Shrink', obj: Shrink, slug: 'shrink' }
];
obstaclesTypes.forEach((obstacleType) => {
    describe(obstacleType.name + ' obstacle tests', () => {
        it('instanciate a new ' + obstacleType.name + ' object', () => {
            expect(new obstacleType.obj()).toBeInstanceOf(obstacleType.obj);
        });
        it('renders the obstacle slug', () => {
            expect(new obstacleType.obj().getSlug()).toBe(obstacleType.slug);
        });
        it('has default params', () => {
            expect(new obstacleType.obj().getParams().slug).toBe(obstacleType.slug);
        });
        it('allows to pass the level default params', () => {
            expect(new obstacleType.obj({ level: 4 }).getParams().level).toBe(4);
        });
        it('is not possible to manually change the slug', () => {
            expect(new obstacleType.obj({ slug: 'overriden-slug' }).getParams().slug).toBe(obstacleType.slug);
        });
        it('returns the level which is 1 by default', () => {
            expect(new obstacleType.obj().getLevel()).toBe(1);
        });
        it('returns the level even when manually set', () => {
            expect(new obstacleType.obj({ level: 4 }).getLevel()).toBe(4);
        });
        it('returns the speed multiplicator which is 1 by default', () => {
            expect(new obstacleType.obj({ level: 4 }).getSpeedMultiplicator()).toBe(1);
        });
    });
});
describe('Choosing the obstacles of a game', () => {
    const ObstaclesManager = require('../../src/managers/obstacles-manager');
    const fakeGame = {};
    it('uses every obstacle by default', () => {
        expect(new ObstaclesManager(fakeGame).getTypes()).toEqual([
            'invaders',
            'hole',
            'press',
            'balls',
            'laser',
            'snake',
            'floor',
            'propeller',
            'missile',
            'rain',
            'shrink'
        ]);
    });
    it('only creates the chosen obstacles', () => {
        const manager = new ObstaclesManager(fakeGame);
        manager.setTypes(['press', 'unknown']);
        expect(manager.getTypes()).toEqual(['press']);
        for (let i = 0; i < 20; i++) {
            manager.initObstacle();
        }
        manager.getObstacles().forEach((obstacle) => {
            expect(obstacle).toBeInstanceOf(Press);
        });
    });
    it('still creates the 4 balls of a balls obstacle', () => {
        const manager = new ObstaclesManager(fakeGame);
        manager.setTypes(['balls']);
        manager.initObstacle();
        expect(manager.getObstacles()).toHaveLength(4);
        manager.getObstacles().forEach((obstacle) => {
            expect(obstacle).toBeInstanceOf(Ball);
        });
    });
    it('sends each shape with the kind of obstacle it belongs to', () => {
        const manager = new ObstaclesManager(fakeGame);
        manager.setTypes(['snake']);
        manager.initObstacle();
        const parts = manager.getObstaclesParts();
        expect(parts.length).toBeGreaterThan(1);
        parts.forEach((part, i) => {
            expect(part.type).toBe('snake');
            expect(part.index).toBe(i);
            expect(part.vertices.length).toBeGreaterThanOrEqual(3);
            expect(part.vertices[0]).toEqual({
                x: expect.any(Number),
                y: expect.any(Number)
            });
        });
    });
    it('falls back to every obstacle when none is chosen', () => {
        const manager = new ObstaclesManager(fakeGame);
        manager.setTypes([]);
        expect(manager.getTypes()).toHaveLength(11);
    });
});
