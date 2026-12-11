"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const fs = require('fs');
const path = require('path');
const controllersDir = path.join(__dirname, 'controllers');
const controllers = fs
    .readdirSync(controllersDir)
    .filter((file) => file.endsWith('.js'))
    .map((file) => path.join(controllersDir, file));
// Prevent multiple controllers loadings
let isLoaded = false;
module.exports = function (app, io) {
    if (isLoaded) {
        return;
    }
    isLoaded = true;
    controllers.map(function (controller) {
        require(controller)(app, io);
    });
    app.use(function (req, res, next) {
        res.status(404).send('bad request');
    });
};
