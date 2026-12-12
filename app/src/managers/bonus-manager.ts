export {}
const helpers = require('../helpers/helpers')
const Mystery = require('../entities/bonus/mystery')
const registry = require('../entities/bonus/registry')

// Every bonus slug a game can use
const ALL_TYPES = [...registry.map((entry: any) => entry.slug), 'mystery']
const _ = require('lodash')

class BonusManager {
  private bonusList: any[]
  private game: any
  private frequency: number
  private lastBonusTime: any
  private types: string[] = [...ALL_TYPES]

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

  static getAllTypes(): string[] {
    return [...ALL_TYPES]
  }

  getTypes() {
    return this.types
  }

  /**
   * Chooses which bonus can appear: unknown slugs are ignored, an empty list
   * means no bonus at all
   */
  setTypes(types: string[]) {
    this.types = ALL_TYPES.filter((slug: string) => types.includes(slug))
  }

  maybeInitBonus() {
    // Avoid 2 bonus at the same second
    if (this.lastBonusTime && this.lastBonusTime > process.hrtime()[0] - 2) {
      return
    }

    if (this.getFrequency() === 0 || this.types.length === 0) {
      return
    }

    if (helpers.getRandomInt(1, 2500 / this.getFrequency()) === 1) {
      this.initBonus()
      this.lastBonusTime = process.hrtime()[0]
    }
  }

  initBonus(params: any = {}) {
    params.game = this.getGame()

    const others = this.types.filter((slug: string) => slug !== 'mystery')
    const withMystery = this.types.includes('mystery')
    if (others.length === 0 && !withMystery) {
      return
    }

    // One bonus out of 8 is a mystery box (or all of them if it is the only
    // one chosen)
    const BonusClass =
      withMystery && (others.length === 0 || helpers.getRandomInt(1, 9) === 1)
        ? Mystery
        : Mystery.pickBonus(others)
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
