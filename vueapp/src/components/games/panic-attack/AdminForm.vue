<template>
  <div class="game-settings">
    <h4 class="game-settings__title">Game settings</h4>

    <div class="setting setting--inline">
      <label class="setting__label" for="roundsNumber">Rounds</label>
      <div class="stepper">
        <button
          type="button"
          class="stepper__btn"
          aria-label="Fewer rounds"
          :disabled="roundsNumber <= 1"
          @click="setOption('roundsNumber', roundsNumber - 1)"
        >
          −
        </button>
        <input
          id="roundsNumber"
          class="stepper__value"
          type="number"
          min="1"
          max="100"
          :value="roundsNumber"
          @input="updateGameOptions"
        />
        <button
          type="button"
          class="stepper__btn"
          aria-label="More rounds"
          :disabled="roundsNumber >= 100"
          @click="setOption('roundsNumber', roundsNumber + 1)"
        >
          +
        </button>
      </div>
    </div>

    <div class="setting setting--inline">
      <label class="setting__label" for="botsNumber">Bots</label>
      <div class="stepper">
        <button
          type="button"
          class="stepper__btn"
          aria-label="Fewer bots"
          :disabled="botsNumber <= 0"
          @click="setOption('botsNumber', botsNumber - 1)"
        >
          −
        </button>
        <input
          id="botsNumber"
          class="stepper__value"
          type="number"
          min="0"
          max="6"
          :value="botsNumber"
          @input="updateGameOptions"
        />
        <button
          type="button"
          class="stepper__btn"
          aria-label="More bots"
          :disabled="botsNumber >= 6"
          @click="setOption('botsNumber', botsNumber + 1)"
        >
          +
        </button>
      </div>
    </div>

    <div v-if="botsNumber > 0" class="setting">
      <div class="setting__label">Bots level</div>
      <div class="segmented" role="radiogroup" aria-label="Bots level">
        <button
          v-for="level in botsLevels"
          :key="level.slug"
          type="button"
          role="radio"
          class="segmented__btn"
          :class="{ 'segmented__btn--on': botsLevel === level.slug }"
          :aria-checked="botsLevel === level.slug"
          :data-level="level.slug"
          @click="setOption('botsLevel', level.slug)"
        >
          {{ level.name }}
        </button>
      </div>
      <p class="bonus-picker__hint">{{ currentBotsLevel.description }}</p>
    </div>

    <div class="setting">
      <label class="setting__label" for="obstaclesSpeed">
        Obstacles speed
        <span class="setting__value">{{ obstaclesSpeed }}</span>
      </label>
      <input
        id="obstaclesSpeed"
        class="range"
        type="range"
        min="1"
        max="30"
        :value="obstaclesSpeed"
        :style="fill(obstaclesSpeed, 1, 30)"
        @input="updateGameOptions"
      />
      <div class="range__ends"><span>Slow</span><span>Fast</span></div>
    </div>

    <div class="setting">
      <label class="setting__label" for="bonusFrequency">
        Bonus frequency
        <span class="setting__value">{{
          bonusFrequency === 0 ? 'None' : bonusFrequency
        }}</span>
      </label>
      <input
        id="bonusFrequency"
        class="range"
        type="range"
        min="0"
        max="10"
        :value="bonusFrequency"
        :style="fill(bonusFrequency, 0, 10)"
        @input="updateGameOptions"
      />
      <div class="range__ends"><span>No bonus</span><span>Lots</span></div>
    </div>

    <div class="setting" :class="{ 'setting--off': bonusFrequency === 0 }">
      <div class="setting__label">
        Bonus
        <span class="bonus-picker__links">
          <button type="button" class="link-btn" @click="setBonusTypes(allSlugs)">
            All
          </button>
          <button type="button" class="link-btn" @click="setBonusTypes([])">
            None
          </button>
        </span>
      </div>
      <ul class="bonus-picker">
        <li v-for="bonus in bonusList" :key="bonus.slug">
          <button
            type="button"
            class="bonus-card"
            :class="{ 'bonus-card--on': isEnabled(bonus.slug) }"
            :aria-pressed="isEnabled(bonus.slug)"
            :data-bonus="bonus.slug"
            @click="toggleBonus(bonus.slug)"
          >
            <span class="bonus-card__icon" :style="iconStyle(bonus)"></span>
            <span class="bonus-card__text">
              <span class="bonus-card__name">{{ bonus.name }}</span>
              <span class="bonus-card__desc">{{ bonus.description }}</span>
            </span>
          </button>
        </li>
      </ul>
      <p v-if="bonusTypes.length === 0" class="bonus-picker__empty">
        No bonus chosen: none will appear.
      </p>
    </div>

    <div class="setting">
      <div class="setting__label">
        Obstacles
        <span class="bonus-picker__links">
          <button
            type="button"
            class="link-btn"
            @click="setObstacleTypes(allObstacleSlugs)"
          >
            All
          </button>
        </span>
      </div>
      <ul class="bonus-picker">
        <li v-for="obstacle in obstacleList" :key="obstacle.slug">
          <button
            type="button"
            class="bonus-card"
            :class="{ 'bonus-card--on': obstacleTypes.includes(obstacle.slug) }"
            :aria-pressed="obstacleTypes.includes(obstacle.slug)"
            :data-obstacle="obstacle.slug"
            @click="toggleObstacle(obstacle.slug)"
          >
            <span
              class="bonus-card__icon bonus-card__icon--obstacle"
              :style="iconStyle(obstacle)"
            ></span>
            <span class="bonus-card__text">
              <span class="bonus-card__name">{{ obstacle.name }}</span>
              <span class="bonus-card__desc">{{ obstacle.description }}</span>
            </span>
          </button>
        </li>
      </ul>
      <p class="bonus-picker__hint">At least one obstacle is needed.</p>
    </div>
  </div>
</template>

<script>
// Same slugs as the server bonus registry, tiles of the bonus sprite
const BONUS_LIST = [
  {
    slug: 'speed',
    name: 'Speed',
    description: 'You move 1.5× faster for 3\u00a0s.',
    imgX: 0,
    imgY: 0
  },
  {
    slug: 'shield',
    name: 'Shield',
    description: 'Obstacles go through you for 3\u00a0s.',
    imgX: 100,
    imgY: 0
  },
  {
    slug: 'points',
    name: 'Points',
    description: 'Win or lose 3, 5 or 10 points at once.',
    imgX: 0,
    imgY: 100
  },
  {
    slug: 'ice',
    name: 'Ice',
    description: 'The others slide around for 4\u00a0s.',
    imgX: 0,
    imgY: 300
  },
  {
    slug: 'heavy',
    name: 'Heavy',
    description: 'The others move at half speed for 4\u00a0s.',
    imgX: 100,
    imgY: 300
  },
  {
    slug: 'fog',
    name: 'Fog',
    description: 'The others only see around themselves for 4\u00a0s.',
    imgX: 200,
    imgY: 300
  },
  {
    slug: 'shockwave',
    name: 'Shockwave',
    description: 'Pushes away the players close to you.',
    imgX: 0,
    imgY: 400
  },
  {
    slug: 'mystery',
    name: 'Mystery',
    description: 'Turns into one of the other chosen bonus.',
    imgX: 100,
    imgY: 400
  }
]

export const ALL_BONUS_TYPES = BONUS_LIST.map((bonus) => bonus.slug)

// Same slugs as the server obstacles manager, tiles of obstacles.svg
const OBSTACLE_LIST = [
  {
    slug: 'invaders',
    name: 'Invaders',
    description: 'Rows of blocks fall from the top.',
    imgX: 0,
    imgY: 0
  },
  {
    slug: 'hole',
    name: 'Wall',
    description: 'A wall sweeps across: find the gap.',
    imgX: 100,
    imgY: 0
  },
  {
    slug: 'press',
    name: 'Press',
    description: 'Two walls close in, then open again.',
    imgX: 200,
    imgY: 0
  },
  {
    slug: 'balls',
    name: 'Balls',
    description: 'Balls fly in from every side.',
    imgX: 300,
    imgY: 0
  },
  {
    slug: 'laser',
    name: 'Laser',
    description: 'Beams flash, then burn: get off the line.',
    imgX: 0,
    imgY: 100
  },
  {
    slug: 'snake',
    name: 'Snake',
    description: 'A chain of blocks winds across the screen.',
    imgX: 100,
    imgY: 100
  },
  {
    slug: 'floor',
    name: 'Trap floor',
    description: 'Tiles light up, then become deadly.',
    imgX: 200,
    imgY: 100
  },
  {
    slug: 'propeller',
    name: 'Propeller',
    description: 'A bar spins faster and faster. Corners are safe.',
    imgX: 300,
    imgY: 100
  },
  {
    slug: 'missile',
    name: 'Missile',
    description: 'Chases the closest player for a few seconds.',
    imgX: 0,
    imgY: 200
  },
  {
    slug: 'rain',
    name: 'Rain',
    description: 'Small blocks pour down everywhere.',
    imgX: 100,
    imgY: 200
  },
  {
    slug: 'shrink',
    name: 'Shrink',
    description: 'The edges close in, then move back.',
    imgX: 200,
    imgY: 200
  }
]

export const ALL_OBSTACLE_TYPES = OBSTACLE_LIST.map((obstacle) => obstacle.slug)

export default {
  name: 'AdminForm',
  data() {
    return {
      bonusList: BONUS_LIST,
      allSlugs: ALL_BONUS_TYPES,
      obstacleList: OBSTACLE_LIST,
      allObstacleSlugs: ALL_OBSTACLE_TYPES,
      botsLevels: [
        {
          slug: 'easy',
          name: 'Easy',
          description: 'Clumsy: they dodge late and never bump into you.'
        },
        {
          slug: 'medium',
          name: 'Medium',
          description: 'They dodge well, grab bonus, and may bump you when close.'
        },
        {
          slug: 'hard',
          name: 'Hard',
          description:
            'Quick and sturdy: watch out for shoulder checks up close.'
        }
      ]
    }
  },
  computed: {
    // All of them until the admin changes something
    bonusTypes() {
      return this.$store.state.gameOptions.bonusTypes || ALL_BONUS_TYPES
    },
    botsNumber() {
      return parseInt(this.$store.state.gameOptions.botsNumber) || 0
    },
    botsLevel() {
      return this.$store.state.gameOptions.botsLevel || 'medium'
    },
    currentBotsLevel() {
      return (
        this.botsLevels.find((level) => level.slug === this.botsLevel) ||
        this.botsLevels[1]
      )
    },
    obstacleTypes() {
      return this.$store.state.gameOptions.obstacleTypes || ALL_OBSTACLE_TYPES
    },
    roundsNumber() {
      return parseInt(this.$store.state.gameOptions.roundsNumber)
    },
    obstaclesSpeed() {
      return parseInt(this.$store.state.gameOptions.obstaclesSpeed)
    },
    bonusFrequency() {
      return parseInt(this.$store.state.gameOptions.bonusFrequency)
    }
  },
  methods: {
    updateGameOptions(e) {
      this.$store.commit('updateGameOption', {
        key: e.target.id,
        value: e.target.value
      })
    },
    // Values are sent as strings: the server ignores a numeric 0
    setOption(key, value) {
      this.$store.commit('updateGameOption', { key, value: String(value) })
    },
    isEnabled(slug) {
      return this.bonusTypes.includes(slug)
    },
    toggleBonus(slug) {
      this.setBonusTypes(
        this.isEnabled(slug)
          ? this.bonusTypes.filter((type) => type !== slug)
          : [...this.bonusTypes, slug]
      )
    },
    setBonusTypes(types) {
      this.$store.commit('updateGameOption', {
        key: 'bonusTypes',
        value: [...types]
      })
    },
    // The last obstacle stays: a round only ends with obstacles
    toggleObstacle(slug) {
      if (!this.obstacleTypes.includes(slug)) {
        this.setObstacleTypes([...this.obstacleTypes, slug])
      } else if (this.obstacleTypes.length > 1) {
        this.setObstacleTypes(this.obstacleTypes.filter((type) => type !== slug))
      }
    },
    setObstacleTypes(types) {
      this.$store.commit('updateGameOption', {
        key: 'obstacleTypes',
        value: [...types]
      })
    },
    // The tile of the sprite, drawn at 40 px (sprite scaled by 0.4)
    iconStyle(bonus) {
      return {
        backgroundPosition: `-${bonus.imgX * 0.4}px -${bonus.imgY * 0.4}px`
      }
    },
    // How much of the slider track is filled, for the CSS
    fill(value, min, max) {
      return { '--fill': `${((value - min) / (max - min)) * 100}%` }
    }
  }
}
</script>
