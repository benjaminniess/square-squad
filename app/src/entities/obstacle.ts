export {}
const Matter = require('matter-js')
const Composite = Matter.Composite
const _ = require('lodash')
import EventEmitter from 'events'

class Obstacle {
  private level: number = 1
  private speedMultiplicator: number = 1
  private bodies: any[] = []
  private params: any
  private eventEmitter: EventEmitter
  private compositeObj: any

  constructor(params: any) {
    this.level = params.level ? params.level : 1
    this.speedMultiplicator = params.speedMultiplicator
      ? params.speedMultiplicator
      : 1

    this.params = params
    this.eventEmitter = new EventEmitter()
    this.compositeObj = Matter.Composite.create({ label: this.getSlug() })
  }

  getParams() {
    return this.params
  }

  getSlug() {
    return this.getParams().slug
  }

  getBodies() {
    return Composite.allBodies(this.getComposite())
  }

  getVertices() {
    let vertices: any[] = []

    _.forEach(this.getBodies(), (matterBody: any) => {
      let bodyVertices: any[] = []
      _.forEach(matterBody.vertices, (vertice: any) => {
        bodyVertices.push({ x: vertice.x, y: vertice.y })
      })

      vertices.push(bodyVertices)
    })

    return vertices
  }

  getEventEmmitter() {
    return this.eventEmitter
  }

  getComposite() {
    return this.compositeObj
  }

  getLevel() {
    return this.level
  }

  getSpeedMultiplicator() {
    return this.speedMultiplicator
  }

  isOver() {
    return _.size(this.getBodies()) === 0
  }

  /**
   * Adds a deadly block (a sensor: it kills players but pushes nothing)
   */
  addRect(x: number, y: number, width: number, height: number, extra = {}) {
    let body = Matter.Bodies.rectangle(x, y, width, height, {
      frictionAir: 0,
      collisionFilter: { group: 2 },
      isSensor: true
    })
    Matter.Body.set(body, {
      customType: 'obstacle',
      customSubType: this.getSlug(),
      ...extra
    })
    Matter.Composite.add(this.getComposite(), body)

    return body
  }

  removeBody(body: any) {
    Matter.Composite.remove(this.getComposite(), body)
  }

  /**
   * Corners of a rectangle centered on x, y, optionally turned by angle
   */
  static rectVertices(
    x: number,
    y: number,
    width: number,
    height: number,
    angle = 0
  ) {
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    return [
      [-width / 2, -height / 2],
      [width / 2, -height / 2],
      [width / 2, height / 2],
      [-width / 2, height / 2]
    ].map(([dx, dy]) => ({
      x: x + dx * cos - dy * sin,
      y: y + dx * sin + dy * cos
    }))
  }

  /**
   * Shapes drawn as a warning, where the obstacle is about to become deadly
   */
  getWarnings(): any[] {
    return []
  }

  loop() {}

  onCollisionStart(obstaclePart: any, bodyB: any) {}
  onCollisionEnd(obstaclePart: any, bodyB: any) {}
}

module.exports = Obstacle
