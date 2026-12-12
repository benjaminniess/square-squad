export {}
const OthersEffect = require('./others-effect')

/**
 * Other players slide: they accelerate and stop slowly
 */
class Ice extends OthersEffect {
  constructor(params: any) {
    super(params)
    this.imgX = 0
    this.imgY = 300
  }

  getEffect() {
    return 'ice'
  }
}

module.exports = Ice
