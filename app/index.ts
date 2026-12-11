import path from 'path'
import express, { Application, Request, Response, NextFunction } from 'express'

// Load dynamic .env file so we can have a static conf for tests
require('dotenv').config({
  path: process.env.NODE_ENV ? `.env.${process.env.NODE_ENV}` : '.env',
  quiet: true
})

// Load new relic agent if env vars are set
if (
  process.env.ENABLE_NEW_RELIC_AGENT &&
  process.env.ENABLE_NEW_RELIC_AGENT === 'true'
) {
  require('newrelic')
}

const app: Application = express()

const cors = require('cors')

// Allow vue app to access node from localhost:1080
let corsOption = {}
if (process.env.NODE_ENV && process.env.NODE_ENV === 'development') {
  corsOption = {
    cors: {
      origin: 'http://localhost:1080',
      methods: ['GET', 'POST']
    }
  }

  app.use(cors(corsOption))
}

const server = require('http').Server(app)

const io = require('socket.io')(server, corsOption)

// Force HTTPS + redirect multiple domains/subdomains
const useSSL = process.env.FORCE_HTTPS && process.env.FORCE_HTTPS === 'true'
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.get('x-forwarded-proto') !== 'https' && useSSL) {
    let domain =
      process.env.FORCE_DOMAIN && process.env.FORCE_DOMAIN !== 'false'
        ? process.env.FORCE_DOMAIN
        : req.headers.host

    res.redirect('https://' + domain)
    return
  }

  if (
    process.env.FORCE_DOMAIN &&
    process.env.FORCE_DOMAIN !== 'false' &&
    process.env.FORCE_DOMAIN !== req.headers.host
  ) {
    res.redirect((useSSL ? 'https://' : 'http://') + process.env.FORCE_DOMAIN)
    return
  }

  next()
})

// Vite build files have a hash in their name: browsers can keep them for good
app.use(
  '/build',
  express.static(path.join(__dirname, '/../vueapp/dist/build'), {
    immutable: true,
    maxAge: '1y'
  })
)
app.use(express.static(path.join(__dirname, '/../vueapp/dist')))

// Enable server listen only if not in a test env
if (!process.env.NODE_ENV || process.env.NODE_ENV != 'test') {
  const PORT = process.env.PORT || 8080
  server.listen(PORT)
}

// Dynamically loads all controllers in lib/controller dir
require('./src/controller')(app, io)

module.exports = server
