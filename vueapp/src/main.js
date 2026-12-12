import { createApp, markRaw } from 'vue'
import { createStore } from 'vuex'
import { createRouter, createWebHistory } from 'vue-router'
import { io } from 'socket.io-client'
import App from './App.vue'
import Home from './components/Home.vue'
import AboutUs from './components/AboutUs.vue'
import Room from './components/Room.vue'
import Rooms from './components/Rooms.vue'
import Page404 from './components/Page404.vue'
import {
  ALL_BONUS_TYPES,
  ALL_OBSTACLE_TYPES
} from './components/games/panic-attack/AdminForm.vue'
import gtag from './gtag'
import '../assets/sass/main.scss'

// The Vite dev server proxies /env and /socket.io to the Node server,
// so the front always talks to its own origin.
const homeUrl = ''

/**
 * Get the dynamic vars (analytics id...) from the server
 */
async function loadEnvData() {
  const response = await fetch(homeUrl + '/env')
  if (!response.ok) {
    throw new Error('loading error.')
  }

  return response.json()
}

loadEnvData()
  .then(bootVueApp)
  .catch((error) => {
    alert(error.message)
  })

/**
 * Run the Vue app once everything is loaded
 *
 * @param object envData
 */
function bootVueApp(envData) {
  // markRaw: the socket must not be wrapped in a reactive proxy
  const socket = markRaw(io(homeUrl, { transports: ['websocket'] }))

  const store = createStore({
    state: {
      socket,
      socketId: null,
      playerData: null,
      gameID: 'panic-attack',
      gameStatus: 'waiting',
      gameOptions: {
        roundsNumber: 3,
        obstaclesSpeed: 10,
        bonusFrequency: 5,
        bonusTypes: [...ALL_BONUS_TYPES],
        obstacleTypes: [...ALL_OBSTACLE_TYPES],
        botsNumber: 0,
        botsLevel: 'medium'
      }
    },
    mutations: {
      updateSocketId(state, socketId) {
        state.socketId = socketId
      },
      updatePlayerData(state, playerData) {
        state.playerData = playerData
      },
      updateGameStatus(state, status) {
        state.gameStatus = status
      },
      updateGameOption(state, gameOptions) {
        state.gameOptions[gameOptions['key']] = gameOptions['value']
      }
    }
  })

  // Keep the socket id reactive (it changes on every reconnection)
  socket.on('connect', () => store.commit('updateSocketId', socket.id))
  socket.on('disconnect', () => store.commit('updateSocketId', null))

  const router = createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/', component: Home },
      { path: '/rooms', component: Rooms },
      { path: '/rooms/:id', component: Room },
      { path: '/about-us', component: AboutUs },
      { path: '/:pathMatch(.*)*', component: Page404 }
    ]
  })

  const app = createApp(App)

  app.config.globalProperties.$globalEnv = {
    version: __APP_VERSION__,
    homeUrl
  }

  // Enable analytics if set
  if (envData.ga_id) {
    app.use(gtag, { id: envData.ga_id })
  }

  app.use(store)
  app.use(router)
  app.mount('#app')
}
