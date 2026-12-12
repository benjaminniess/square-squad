<template>
  <section class="room-section play-section" id="section-play">
    <div class="play-section__wrapper">
      <aside class="play-section__aside">
        <Logo />
        <div class="play-section__infos">
          <h3 class="rooms-list__title">Room: {{ room.roomName }}</h3>
          <h4 id="round-number">
            Round {{ gameData.currentRound }}/{{ gameData.totalRounds }}
          </h4>
          <ul v-if="players" class="players-list players">
            <li
              v-for="(player, player_key) in players"
              :key="player_key"
              :style="{ color: player.color }"
            >
              {{ player.nickname }}
              <!--<span v-if="player.isAdmin">[Admin]</span>-->
              <span v-if="player.id == currentPlayer">[You]</span>
              <span v-if="player.isBot">[Bot]</span>
              <span v-if="player.alive !== true">[Dead]</span>
              <span>[{{ player.score }}]</span>
            </li>
          </ul>
          <h1 v-if="pointsText">
            {{ pointsText }}
          </h1>
        </div>
      </aside>
      <div class="play-section__canvas">
        <h1
          v-if="gameData.timeLeft > 0"
          class="play-section__countdown"
          style="opacity: 1;"
          id="countdown-text"
        >
          {{ gameData.timeLeft }}
        </h1>
        <canvas
          id="gameCanvas"
          :width="canvasWidth"
          :height="canvasWidth"
        ></canvas>

        <div class="play-section__joystick">
          <Joystick @change="handleChange($event)" />
        </div>
      </div>
    </div>
  </section>
</template>

<script>
import Logo from './common/Logo.vue'
import Joystick from './common/Joystick.vue'

export default {
  name: 'GameSection',
  mounted() {
    let socket = this.$store.state.socket
    window.addEventListener('keydown', this.keyDownHandler)
    window.addEventListener('keyup', this.keyUpHandler)

    const particlesElement = document.getElementById('particles-js')
    if (particlesElement) {
      particlesElement.style.opacity = 0
    }

    // Named handlers: socket.off(event) alone would also remove the ones of
    // the parent Room component
    this.onStartGameResult = (data) => {
      if (data.success) {
        this.pointsText = null
      }
    }
    socket.on('start-game-result', this.onStartGameResult)

    let canvas = document.getElementById('gameCanvas')
    let ctx = canvas ? canvas.getContext('2d') : null

    let bonusImage = new Image()
    bonusImage.src = this.$globalEnv.homeUrl + '/assets/images/bonus.svg'

    let currentTime = Date.now()
    let blinkOn = true
    let squareSize = 30
    // Sprite tiles of the effects other players can put on you
    const effectTiles = {
      ice: { imgX: 0, imgY: 300 },
      heavy: { imgX: 100, imgY: 300 },
      fog: { imgX: 200, imgY: 300 }
    }
    // The server sends 100 frames per second: keep the latest one and draw it
    // at the screen pace, only when a new one came in
    let latestData = null
    this.onRefreshCanvas = (data) => {
      if (Number.isInteger(data.score)) {
        this.pointsText = data.score
      }
      latestData = data
    }
    socket.on('refresh-canvas', this.onRefreshCanvas)

    const drawLoop = () => {
      this.animationFrame = requestAnimationFrame(drawLoop)
      if (!latestData || !ctx) {
        return
      }
      const data = latestData
      latestData = null

      let canvasWidth = window.innerWidth > 700 ? 700 : window.innerWidth
      if (this.canvasWidth !== canvasWidth) {
        this.canvasWidth = canvasWidth
      }

      function rationalize(num) {
        return (num * canvasWidth) / 700
      }
      // Blink ON/OFF system for bonus about to end
      var loopTime = Date.now()
      if (loopTime - currentTime > 200) {
        blinkOn = !blinkOn
        currentTime = loopTime
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height)

      data.bonusList.map((bonus) => {
        ctx.beginPath()
        ctx.drawImage(
          bonusImage,
          bonus.imgX,
          bonus.imgY,
          100,
          100,
          rationalize(bonus.x),
          rationalize(bonus.y),
          rationalize(bonus.width),
          rationalize(bonus.height)
        )
        ctx.fillStyle = '#00DD00'
        ctx.fill()
        ctx.closePath()
      })

      if (data.debugBodies.length > 0) {
        data.debugBodies.map((vertice, i) => {
          ctx.beginPath()
          ctx.rect(
            rationalize(vertice.x - 5),
            rationalize(vertice.y - 5),
            rationalize(10),
            rationalize(10)
          )
          ctx.fillStyle = '#DDDD00'
          ctx.fill()
          ctx.closePath()
        })
      }

      // Where an obstacle is about to become deadly: blinking light red
      if (data.warnings && data.warnings.length > 0) {
        ctx.fillStyle = blinkOn
          ? 'rgba(221, 0, 0, 0.28)'
          : 'rgba(221, 0, 0, 0.14)'
        data.warnings.forEach((shape) => {
          ctx.beginPath()
          shape.forEach((vertice, i) => {
            if (i === 0) {
              ctx.moveTo(rationalize(vertice.x), rationalize(vertice.y))
            } else {
              ctx.lineTo(rationalize(vertice.x), rationalize(vertice.y))
            }
          })
          ctx.closePath()
          ctx.fill()
        })
      }

      if (data.obstacles) {
        data.obstacles.map((obstacle) => {
          ctx.beginPath()
          ctx.fillStyle = '#DD0000'
          obstacle.map((vertice, i) => {
            if (i === 0) {
              ctx.moveTo(rationalize(vertice.x), rationalize(vertice.y))
            } else {
              ctx.lineTo(rationalize(vertice.x), rationalize(vertice.y))
            }
          })

          ctx.fill()
          ctx.closePath()
        })
      }

      for (const [key, player] of Object.entries(data.players)) {
        if (player.alive) {
          ctx.beginPath()
          ctx.rect(
            rationalize(player.x - squareSize / 2),
            rationalize(player.y - squareSize / 2),
            rationalize(squareSize),
            rationalize(squareSize)
          )
          ctx.fillStyle = player.color
          ctx.fill()
          ctx.closePath()

          // Bots: a robot face (two eyes and an antenna)
          if (player.isBot) {
            const left = player.x - squareSize / 2
            const top = player.y - squareSize / 2
            ctx.fillStyle = '#ffffff'
            ctx.fillRect(
              rationalize(left + 6),
              rationalize(top + 9),
              rationalize(7),
              rationalize(7)
            )
            ctx.fillRect(
              rationalize(left + 17),
              rationalize(top + 9),
              rationalize(7),
              rationalize(7)
            )
            ctx.fillRect(
              rationalize(left + 8),
              rationalize(top + 21),
              rationalize(14),
              rationalize(3)
            )
            ctx.fillStyle = player.color
            ctx.fillRect(
              rationalize(left + 13),
              rationalize(top - 8),
              rationalize(4),
              rationalize(8)
            )
            ctx.fillStyle = '#edb035'
            ctx.fillRect(
              rationalize(left + 11),
              rationalize(top - 13),
              rationalize(8),
              rationalize(6)
            )
          }

          if (player.bonus && (!player.bonusBlinking || blinkOn)) {
            ctx.beginPath()
            ctx.drawImage(
              bonusImage,
              player.bonus.imgX,
              player.bonus.imgY,
              100,
              100,
              rationalize(player.x + squareSize / 2),
              rationalize(player.y + squareSize / 2),
              rationalize((player.bonus.width * 2) / 3),
              rationalize((player.bonus.height * 2) / 3)
            )
            ctx.fillStyle = '#00DD00'
            ctx.fill()
            ctx.closePath()
          }

          // Effects put on this player by others: small icons above it
          const effects = Object.keys(player.effects || {})
          if (effects.includes('ice')) {
            ctx.strokeStyle = '#8fd8ea'
            ctx.lineWidth = rationalize(4)
            ctx.strokeRect(
              rationalize(player.x - squareSize / 2),
              rationalize(player.y - squareSize / 2),
              rationalize(squareSize),
              rationalize(squareSize)
            )
          }
          effects.forEach((effect, i) => {
            const effectTile = effectTiles[effect]
            if (!effectTile) {
              return
            }
            const size = 16
            ctx.drawImage(
              bonusImage,
              effectTile.imgX,
              effectTile.imgY,
              100,
              100,
              rationalize(
                player.x - (effects.length * (size + 2)) / 2 + i * (size + 2)
              ),
              rationalize(player.y - squareSize / 2 - size - 4),
              rationalize(size),
              rationalize(size)
            )
          })
        } else {
          if (key === this.currentPlayer) {
            ctx.font = "30px 'Zen Dots', cursive"
            ctx.textAlign = 'center'
            ctx.fillStyle = '#de564a'
            ctx.fillText(
              'You are DEAD!',
              rationalize(canvas.width / 2),
              rationalize(canvas.width / 2)
            )
          }
        }
      }

      // Shockwave: a ring growing from where the bonus was taken
      ;(data.effects || []).forEach((effect) => {
        if (effect.type !== 'shockwave') {
          return
        }
        ctx.beginPath()
        ctx.strokeStyle = `rgba(30, 146, 148, ${1 - effect.progress})`
        ctx.lineWidth = rationalize(8)
        ctx.arc(
          rationalize(effect.x),
          rationalize(effect.y),
          rationalize(20 + effect.progress * 200),
          0,
          Math.PI * 2
        )
        ctx.stroke()
        ctx.closePath()
      })

      // Fog: you only see a circle around your own square
      const me = data.players[this.currentPlayer]
      if (me && me.alive && me.effects && me.effects.fog) {
        ctx.beginPath()
        ctx.rect(0, 0, canvas.width, canvas.height)
        // Drawn the other way round: the circle becomes a hole in the fog
        ctx.moveTo(rationalize(me.x + 90), rationalize(me.y))
        ctx.arc(
          rationalize(me.x),
          rationalize(me.y),
          rationalize(90),
          0,
          Math.PI * 2,
          true
        )
        ctx.fillStyle = 'rgba(40, 52, 58, 0.97)'
        ctx.fill()
        ctx.closePath()
      }
    }
    this.animationFrame = requestAnimationFrame(drawLoop)
  },
  unmounted() {
    // Not to have double listener next time the component is mounted
    cancelAnimationFrame(this.animationFrame)
    this.$store.state.socket.off('refresh-canvas', this.onRefreshCanvas)

    window.removeEventListener('keyup', this.keyUpHandler)
    window.removeEventListener('keydown', this.keyDownHandler)

    document.getElementById('particles-js').style.opacity = 1

    this.$store.state.socket.off('start-game-result', this.onStartGameResult)
  },
  computed: {
    currentPlayer() {
      return this.$store.state.socketId
    }
  },
  data() {
    return {
      canvasWidth: window.innerWidth > 700 ? 700 : window.innerWidth,
      pointsText: null
    }
  },
  props: {
    players: { type: Array, default: () => [] },
    room: { type: Object, default: () => ({}) },
    gameData: { type: Object, default: () => ({}) }
  },
  components: {
    Logo,
    Joystick
  },
  methods: {
    keyDownHandler(e) {
      this.pressKey(e.keyCode)
    },
    keyUpHandler(e) {
      this.releaseKey(e.keyCode)
    },
    handleChange(event) {
      let limit = 20
      if (event.x < -limit) {
        this.pressKey(37)
      } else if (event.x > limit) {
        this.pressKey(39)
      } else {
        this.releaseKey(39)
        this.releaseKey(37)
      }

      if (event.y < -limit) {
        this.pressKey(38)
      } else if (event.y > limit) {
        this.pressKey(40)
      } else {
        this.releaseKey(38)
        this.releaseKey(40)
      }
    },
    pressKey(keyNumber) {
      this.$store.state.socket.emit('keyPressed', { key: keyNumber })
    },
    releaseKey(keyNumber) {
      this.$store.state.socket.emit('keyUp', { key: keyNumber })
    }
  }
}
</script>
