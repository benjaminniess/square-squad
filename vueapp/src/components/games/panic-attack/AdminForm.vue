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
  </div>
</template>

<script>
export default {
  name: 'AdminForm',
  computed: {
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
    // How much of the slider track is filled, for the CSS
    fill(value, min, max) {
      return { '--fill': `${((value - min) / (max - min)) * 100}%` }
    }
  }
}
</script>
