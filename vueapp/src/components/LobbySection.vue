<template>
  <section class="room-section lobby-section" id="section-lobby">
    <div class="wrapper">
      <Logo />
      <h3 class="rooms-list__title">Room: {{ room.roomName }}</h3>

      <ul v-if="players" class="players-list players no-score">
        <li
          v-for="(player, player_key) in players"
          :key="player_key"
          :style="{ color: player.color }"
        >
          {{ player.nickname }}
          <span v-if="player.isAdmin" class="tag tag--admin">Admin</span>
          <span v-if="player.isBot" class="tag tag--bot">Bot</span>
          <span v-if="player.id == currentPlayer" class="tag tag--you"
            >You</span
          >
        </li>
      </ul>

      <div v-if="isAdmin == true" id="admin-section">
        <AdminForm />
      </div>
      <p v-else class="lobby-waiting">
        Waiting for the admin to start the game…
      </p>

      <div class="actions">
        <button type="button" class="btn" @click="back">Back</button>
        <button
          v-if="isAdmin == true"
          type="button"
          class="btn btn--primary"
          @click="startGame"
        >
          Play
        </button>
      </div>
    </div>
  </section>
</template>

<script>
import Logo from './common/Logo.vue'
import AdminForm from './games/panic-attack/AdminForm.vue'

export default {
  name: 'LobbySection',
  components: {
    Logo,
    AdminForm
  },
  data() {
    return {
      roundsNumber: 3,
      obstaclesSpeed: 15,
      bonusFrequency: 5
    }
  },
  props: {
    players: { type: Array, default: () => [] },
    room: { type: Object, default: () => ({}) }
  },
  computed: {
    isAdmin() {
      let isAdmin = false
      this.players.map((player) => {
        if (player.id === this.currentPlayer && player.isAdmin) {
          isAdmin = true
        }
      })

      return isAdmin
    },
    currentPlayer() {
      return this.$store.state.socketId
    },
    // What the admin chose for bots, to show them to everyone in the lobby
    botsRequest() {
      const options = this.$store.state.gameOptions
      if (!this.isAdmin || !options || !this.room.roomSlug) {
        return null
      }

      return JSON.stringify({
        roomSlug: this.room.roomSlug,
        botsNumber: options.botsNumber,
        botsLevel: options.botsLevel
      })
    }
  },
  watch: {
    botsRequest: {
      immediate: true,
      handler(request) {
        if (request) {
          this.$store.state.socket.emit('room-bots', JSON.parse(request))
        }
      }
    }
  },
  methods: {
    back() {
      this.$router.push('/rooms')
    },
    startGame() {
      this.$store.state.socket.emit('start-game', {
        roomSlug: this.room.roomSlug,
        ...this.$store.state.gameOptions
      })

      if (this.$gtag) {
        this.$gtag.event('startGame', {
          playersCount: this.players.length,
          ...this.$store.state.gameOptions
        })
      }
    }
  }
}
</script>

<!-- Add "scoped" attribute to limit CSS to this component only -->
<style scoped></style>
