/**
 * Generates the bonus sprite: vueapp/public/assets/images/bonus.svg
 *
 *   node scripts/bonus-sprite.mjs
 *
 * Every bonus is a 100x100 tile in a 300x500 sheet. The server sends the
 * tile position (imgX, imgY) and the front draws that part of the sheet.
 *
 *            x=0        x=100      x=200
 *   y=0      speed      shield     slow (not used yet)
 *   y=100    +3         +5         +10
 *   y=200    -3         -5         -10
 *   y=300    ice        heavy      fog
 *   y=400    shockwave  mystery
 *
 * Icons are made of blocks, like the letters of the logo. Border colour
 * tells the bonus family: green = power, yellow = points, red = penalty,
 * violet = mystery.
 */
import { writeFileSync } from 'node:fs'

const C = {
  teal: '#1e9294',
  red: '#de5649',
  green: '#64a069',
  yellow: '#edb035',
  violet: '#8e5ea2',
  white: '#ffffff'
}

const rect = (x, y, w, h, fill) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`

// Draws a block pattern: every "X" is a c x c square
const blocks = (rows, ox, oy, c, fill) =>
  rows
    .map((row, j) =>
      [...row]
        .map((ch, i) => (ch === 'X' ? rect(ox + i * c, oy + j * c, c, c, fill) : ''))
        .join('')
    )
    .join('')

const tile = (x, y, border, body) =>
  `<g transform="translate(${x} ${y})">${rect(0, 0, 100, 100, border)}${rect(10, 10, 80, 80, C.white)}${body}</g>`

const DIGITS = {
  0: ['XXX', 'X.X', 'X.X', 'X.X', 'XXX'],
  1: ['.X.', 'XX.', '.X.', '.X.', 'XXX'],
  3: ['XXX', '..X', 'XXX', '..X', 'XXX'],
  5: ['XXX', 'X..', 'XXX', '..X', 'XXX']
}

function score(n) {
  const digits = String(Math.abs(n))
  const c = 8
  const digitWidth = 3 * c
  const gap = 4
  const width = digits.length * digitWidth + (digits.length - 1) * gap
  const ox = 50 - width / 2

  let body =
    n < 0
      ? rect(38, 22, 24, 8, C.red)
      : rect(46, 14, 8, 22, C.yellow) + rect(39, 21, 22, 8, C.yellow)

  ;[...digits].forEach((d, i) => {
    body += blocks(DIGITS[d], ox + i * (digitWidth + gap), 40, c, C.teal)
  })

  return body
}

// A square leaving speed trails behind it
const speed = () =>
  rect(56, 38, 24, 24, C.yellow) +
  rect(22, 38, 26, 6, C.teal) +
  rect(14, 47, 34, 6, C.teal) +
  rect(26, 56, 22, 6, C.teal)

// A block shield with a cross
const shield = () =>
  blocks(['XXXXXXX', 'X.....X', 'X.....X', 'X.....X', 'X.....X', '.X...X.', '..XXX..'], 22, 20, 8, C.teal) +
  rect(46, 34, 8, 24, C.yellow) +
  rect(38, 42, 24, 8, C.yellow)

// A block hourglass
const slow = () =>
  blocks(['XXXXX', 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X', 'XXXXX'], 30, 22, 8, C.teal) +
  rect(46, 38, 8, 6, C.yellow) +
  rect(38, 62, 24, 8, C.yellow)

// A block snowflake
const ice = () =>
  blocks(['X..X..X', '.X.X.X.', '..XXX..', 'XXX.XXX', '..XXX..', '.X.X.X.', 'X..X..X'], 22, 22, 8, C.teal) +
  rect(46, 46, 8, 8, C.yellow)

// A block kettlebell
const heavy = () =>
  blocks(['..XXX..', '.X...X.', '.X...X.', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.'], 22, 22, 8, C.teal) +
  rect(30, 54, 40, 8, C.yellow)

// A block cloud over fog stripes
const fog = () =>
  blocks(['...XX...', '.XXXXXX.', 'XXXXXXXX'], 18, 22, 8, C.teal) +
  rect(26, 54, 48, 8, C.yellow) +
  rect(18, 66, 40, 8, C.teal) +
  rect(42, 78, 40, 4, C.teal)

// Rings around a square
const shockwave = () =>
  blocks(['XX..X..XX', 'X.......X', '..XXXXX..', '..X...X..', 'X.X...X.X', '..X...X..', '..XXXXX..', 'X.......X', 'XX..X..XX'], 14, 14, 8, C.teal) +
  rect(46, 46, 8, 8, C.yellow)

// A block question mark
const mystery = () =>
  blocks(['.XXX.', 'X...X', '....X', '..XX.', '..X..', '.....'], 30, 18, 9, C.teal) +
  rect(48, 72, 9, 9, C.yellow)

const tiles = [
  tile(0, 0, C.green, speed()),
  tile(100, 0, C.green, shield()),
  tile(200, 0, C.red, slow()),
  tile(0, 100, C.yellow, score(3)),
  tile(100, 100, C.yellow, score(5)),
  tile(200, 100, C.yellow, score(10)),
  tile(0, 200, C.red, score(-3)),
  tile(100, 200, C.red, score(-5)),
  tile(200, 200, C.red, score(-10)),
  tile(0, 300, C.green, ice()),
  tile(100, 300, C.green, heavy()),
  tile(200, 300, C.green, fog()),
  tile(0, 400, C.green, shockwave()),
  tile(100, 400, C.violet, mystery())
]

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="500" viewBox="0 0 300 500" shape-rendering="crispEdges">${tiles.join('')}</svg>\n`

const target = new URL('../vueapp/public/assets/images/bonus.svg', import.meta.url)
writeFileSync(target, svg)
console.log('Written', target.pathname)
