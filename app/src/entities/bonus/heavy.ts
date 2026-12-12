export {}
const OthersEffect = require('./others-effect')

/**
 * Other players move at half speed
 */
class Heavy extends OthersEffect {
  constructor(params: any) {
    super(params)
    this.imgX = 100
    this.imgY = 300
  }

  getEffect() {
    return 'heavy'
  }
}

module.exports = Heavy
