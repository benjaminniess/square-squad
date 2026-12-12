export {}
const OthersEffect = require('./others-effect')

/**
 * Other players only see a small circle around their square (drawn by the
 * front)
 */
class Fog extends OthersEffect {
  constructor(params: any) {
    super(params)
    this.imgX = 200
    this.imgY = 300
  }

  getEffect() {
    return 'fog'
  }
}

module.exports = Fog
