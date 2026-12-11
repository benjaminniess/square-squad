import { Application } from 'express'
import { Socket } from 'socket.io'
const fs = require('fs')
const path = require('path')

const controllersDir = path.join(__dirname, 'controllers')
const controllers = fs
  .readdirSync(controllersDir)
  .filter((file: string) => file.endsWith('.js'))
  .map((file: string) => path.join(controllersDir, file))

// Prevent multiple controllers loadings
let isLoaded = false

module.exports = function (app: Application, io: Socket) {
  if (isLoaded) {
    return
  }

  isLoaded = true
  controllers.map(function (controller: any) {
    require(controller)(app, io)
  })

  app.use(function (req, res, next) {
    res.status(404).send('bad request')
  })
}
