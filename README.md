# Square Squad

> Square Squad is a multiplayer in browser game based on socket.io communication between Vue.js and Node.js. You can play it on [square-squad.com](https://square-squad.com) and tell us about your experience here on in our [Discord channel](https://discord.com/invite/zGZ2TVw6e4)

## :building_construction: Local Setup

Requires Node.js 20 or later.

```bash
# install the dependencies and build both the back end and the front end
npm run build

# copy the default configuration
cp .env_example .env

# start everything with hot reload: TypeScript watcher, Node server (localhost:8080)
# and Vite front end (localhost:1080, proxies /env and /socket.io to the server)
npm run dev
```

> You can now play on localhost:1080

To run the built version only (as in production): `npm start`, then open localhost:8080.

## :test_tube: Tests command

To test the back end (compiles first, then runs Jest on `build/__tests__`)

`npm test`

To test the front end (Vitest)

`cd vueapp && npm test`

## :gear: .env file

You can copy the `.env_example` file at the root directory and name it `.env`. Then, you can adapt configuration as follow:

```
MATTER_DEBUG=true=false
ENABLE_NEW_RELIC_AGENT: (bool) Set to true if you need some New Relic performances feedbacks
NEW_RELIC_LICENSE_KEY: (string) A new relic licence key
NEW_RELIC_APP_NAME: (string) The New Relic app name
COUNTDOWN: (Int) A number of seconds for the game countdown. Set to 1 for a 1 second countdown
FORCE_HTTPS: (bool) Use SSL?
FORCE_DOMAIN: (String) If multiple domains linked to the app, you can define the main one (eg. my-env.com)
DISABLE_OBSTACLES: (bool) Your can disable all obstacles for test purpose
ADMIN_PASSWORD: The password to access the /admin view
```

## Changelog

### :package: 2.0.0 - 2026-12-11

- :arrow_up: Front end migrated to Vue 3, Vite, vue-router and Vuex 4, Sass compiled by Vite (no more webpack/gulp)
- :arrow_up: Back end on TypeScript 7, Express 5, socket.io 4.8, matter-js 0.20 and Jest 30
- :test_tube: Front-end tests moved to Vitest
- :rocket: `npm run dev` starts the server, the TypeScript watcher and the front end together

### :package: 1.2.9 - 2021-08-16

- :recycle: First basic code conversion to TypeScript.
- :test_tube: Converted tests to TypeScript as well

### :package: 1.2.8 - 2021-08-13

- :sparkles: Score changer bonus are now declined into +3, +5, +10 and -3, -5, -10
- :recycle: Removed last global var using DI
- :test_tube: Added some more tests on bonus

### :package: 1.2.7 - 2021-08-11

- :lock: Security update of package depenencies
- :test_tube: Added some more tests on rooms and players actions
- :recycle: Code refacto to remove most of the global var usage in index.js

### :package: 1.2.6 - 2021-08-02

- :sparkles: Added tests to Vue components

### :package: 1.2.5 - 2021-07-21

- :sparkles: Joystick in mobile version
- :sparkles: Allowed room url sharing with auto join

### :package: 1.2.4 - 2021-07-18

- :sparkles: Added touch control + media query to make the game work on mobile
- :test_tube: Added unit tests on main socket actions

### :package: 1.2.3 - 2021-07-15

- :bug: Fixed simultanous collisions
- :bug: Fixed bodies not removed after death
- :bug: Fixed crash after socket is lost

### :package: 1.2.2 - 2021-07-14

- :sparkles: Google Analytics when env var is set
- :bug: Fixed multi domains + SSL redirection
- :bug: Fixed 404 page

### :package: 1.2.1 - 2021-07-11

- :bug: Fixed about us link
- :bug: Fixed version number in footer

### :package: 1.2.0 - 2021-07-11

- :recycle: Refactored the whole application to use Vue.js
