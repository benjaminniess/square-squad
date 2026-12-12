export {}
const helpers = require('../helpers/helpers')
const Mystery = require('../entities/bonus/mystery')
const _ = require('lodash')

class BonusManager {
  private bonusList: any[]
  private game: any
  private frequency: number
  private lastBonusTime: any

  constructor(game: any) {
    this.bonusList = []
    this.game = game
    this.frequency = 5
    this.lastBonusTime = null
  }

  getBonus() {
    return this.bonusList
  }

  getGame() {
    return this.game
  }

  getFrequency() {
    return this.frequency
  }

  resetBonus() {
    this.bonusList = []
  }

  setFrequency(frequency: number) {
    this.frequency = frequency
  }

  maybeInitBonus() {
    // Avoid 2 bonus at the same second
    if (this.lastBonusTime && this.lastBonusTime > process.hrtime()[0] - 2) {
      return
    }

    if (this.getFrequency() === 0) {
      return
    }

    if (helpers.getRandomInt(1, 2500 / this.getFrequency()) === 1) {
      this.initBonus()
      this.lastBonusTime = process.hrtime()[0]
    }
  }

  initBonus(params: any = {}) {
    params.game = this.getGame()

    // One bonus out of 8 is a mystery box
    const BonusClass =
      helpers.getRandomInt(1, 9) === 1 ? Mystery : Mystery.pickBonus()
    this.bonusList.push(new BonusClass(params))
  }

  getActiveBonus() {
    let activeBonus: any[] = []

    _.forEach(this.getBonus(), (bonus: any, bonusKey: string) => {
      if (!bonus.isTriggered()) {
        activeBonus.push(bonus)
      }
    })

    return activeBonus
  }
}

module.exports = BonusManager
