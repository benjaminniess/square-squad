export {}
import EventEmitter from 'events'
const { canvasWidth } = require('../config/main')
const helpers = require('../helpers/helpers')
const Matter = require('matter-js')
const Composite = Matter.Composite

const Press = require('../entities/obstacles/press')
const SimpleHole = require('../entities/obstacles/simple-hole')
const SpaceInvaders = require('../entities/obstacles/space-invaders')
const Ball = require('../entities/obstacles/ball')
const Laser = require('../entities/obstacles/laser')
const Snake = require('../entities/obstacles/snake')
const Floor = require('../entities/obstacles/floor')
const Propeller = require('../entities/obstacles/propeller')
const Missile = require('../entities/obstacles/missile')
const Rain = require('../entities/obstacles/rain')
const Shrink = require('../entities/obstacles/shrink')
const _ = require('lodash')

// Obstacle slugs the lobby can choose, and their class ("balls" is made of
// 4 Ball obstacles, see initObstacle)
const CLASSES: { [slug: string]: any } = {
  invaders: SpaceInvaders,
  hole: SimpleHole,
  press: Press,
  balls: Ball,
  laser: Laser,
  snake: Snake,
  floor: Floor,
  propeller: Propeller,
  missile: Missile,
  rain: Rain,
  shrink: Shrink
}
const ALL_TYPES = Object.keys(CLASSES)

class ObstaclesManager {
  private obstacles: any[]
  private level: number
  private game: any
  private compositeObj: any
  private eventEmitter: EventEmitter
  private walls: any
  private startLevel: number = 1
  private types: string[] = [...ALL_TYPES]

  constructor(game: any) {
    this.obstacles = []
    this.level = 0
    this.game = game
    this.compositeObj = Matter.Composite.create({ label: 'obstacles' })
    this.eventEmitter = new EventEmitter()

    this.walls = Composite.create({ label: 'walls' })
    this.initWalls()
  }

  initWalls() {
    let commonProperties = {
      isStatic: true,
      collisionFilter: {
        category: 0x0010,
        mask: 0x1001
      },
      customType: 'wall'
    }

    Matter.Composite.add(this.walls, [
      // Top
      Matter.Bodies.rectangle(
        canvasWidth / 2,
        -5,
        canvasWidth,
        10,
        commonProperties
      ),
      // Left
      Matter.Bodies.rectangle(
        -5,
        canvasWidth / 2,
        10,
        canvasWidth,
        commonProperties
      ),
      // Right
      Matter.Bodies.rectangle(
        canvasWidth + 5,
        canvasWidth / 2,
        10,
        canvasWidth,
        commonProperties
      ),
      // Bottom
      Matter.Bodies.rectangle(
        canvasWidth / 2,
        canvasWidth + 5,
        canvasWidth,
        10,
        commonProperties
      )
    ])
  }

  getGame() {
    return this.game
  }

  getComposite() {
    return this.compositeObj
  }

  getWallsComposite() {
    return this.walls
  }

  getObstacles() {
    return this.obstacles
  }

  getComposites() {
    return Matter.Composite.allComposites(this.getComposite())
  }

  resetObstacles() {
    _.forEach(this.getComposites(), (obstacle: any) => {
      Matter.Composite.remove(this.getComposite(), obstacle, true)
    })

    this.level = 0
    this.obstacles = []
  }

  /**
   * Every deadly shape with the kind of obstacle it belongs to, so that the
   * screen can draw each family with its own material. "index" is the rank of
   * the shape in its obstacle (0 is the snake's head).
   */
  getObstaclesParts() {
    const parts: any[] = []
    _.forEach(this.getObstacles(), (obstacle: any) => {
      obstacle.getVertices().forEach((vertices: any[], index: number) => {
        parts.push({ type: obstacle.getSlug(), index, vertices })
      })
    })

    return parts
  }

  getStartLevel() {
    return this.startLevel
  }

  getLevel() {
    return this.level
  }

  getDynamicLevel() {
    return this.getLevel() + this.getStartLevel()
  }

  getEventEmmitter() {
    return this.eventEmitter
  }

  getObstacleFromBodyID(bodyID: string) {
    let matchedObstacle = null
    _.forEach(this.getObstacles(), (obstacle: any) => {
      _.forEach(obstacle.getBodies(), (body: any) => {
        if (body.id === bodyID) {
          matchedObstacle = obstacle
        }
      })
    })

    return matchedObstacle
  }

  static getAllTypes(): string[] {
    return [...ALL_TYPES]
  }

  getTypes() {
    return this.types
  }

  /**
   * Chooses which obstacles can appear. Unknown slugs are ignored, and an
   * empty list means all of them: a round needs obstacles to end
   */
  setTypes(types: string[]) {
    const chosen = ALL_TYPES.filter((slug: string) => types.includes(slug))
    this.types = chosen.length > 0 ? chosen : [...ALL_TYPES]
  }

  setStartLevel(level: number) {
    this.startLevel = level
  }
  setLevel(level: number) {
    this.level = level
  }

  initObstacle(params: any = {}) {
    let slug =
      params.obstacleSlug ||
      this.types[helpers.getRandomInt(0, this.types.length)]

    params.level = this.getDynamicLevel()
    // Some obstacles need the players (a missile chases them)
    params.game = this.getGame()

    if (slug === 'balls') {
      if (typeof params.count === 'undefined') {
        params.count = 4
      }

      if (params.count <= 0) {
        return
      }

      this.addObstacle(new Ball(params))
      params.count--
      params.obstacleSlug = slug
      this.initObstacle(params)
      return
    }

    this.addObstacle(new CLASSES[slug](params))
  }

  addObstacle(newObstacle: any) {
    newObstacle
      .getEventEmmitter()
      .on('obstaclePartOver', (obstaclePart: any) => {
        Matter.Composite.remove(newObstacle.getComposite(), obstaclePart)
      })

    this.obstacles.push(newObstacle)

    Matter.Composite.add(this.getComposite(), newObstacle.getComposite())
  }

  getObstaclesWarnings() {
    let warnings: any[] = []
    this.getObstacles().forEach((obstacle: any) => {
      warnings = warnings.concat(obstacle.getWarnings())
    })

    return warnings
  }

  updateObstacles() {
    _.forEach(this.getObstacles(), (obstacle: any, obstacleKey: any) => {
      obstacle.loop()
      if (obstacle.isOver()) {
        Matter.Composite.remove(
          this.getComposite(),
          obstacle.getComposite(),
          true
        )

        this.getEventEmmitter().emit('obstacleOver', {})
        delete this.obstacles[obstacleKey]
      }
    })
    this.obstacles = this.obstacles.filter(Boolean)
  }
}

module.exports = ObstaclesManager
