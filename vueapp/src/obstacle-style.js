/**
 * How obstacles look: flat shapes, one color of the game palette per family
 * of obstacles (see assets/sass/base/_colors.scss).
 */

export const PALETTE = {
  flame: '#de564a',
  tulip: '#edb035',
  forest: '#64a069',
  bottle: '#0b3737',
  elm: '#1e9294'
}

export const COLORS = {
  // Things thrown at you
  ball: PALETTE.flame,
  missile: PALETTE.flame,
  // Heavy machinery
  press: PALETTE.bottle,
  shrink: PALETTE.bottle,
  propeller: PALETTE.bottle,
  // Light and burning floor
  laser: PALETTE.tulip,
  floor: PALETTE.tulip,
  // Water and walls with a gap
  rain: PALETTE.elm,
  'simple-hole': PALETTE.elm,
  // Creatures
  snake: PALETTE.forest,
  'space-invader': PALETTE.forest
}

export const DEFAULT_COLOR = PALETTE.flame

/**
 * Older servers send a plain list of corners: treat it as an unknown obstacle
 */
export function normalizePart(part) {
  if (Array.isArray(part)) {
    return { type: null, index: 0, vertices: part }
  }
  return part
}

export function getColor(type) {
  return COLORS[type] || DEFAULT_COLOR
}

/**
 * Two white eyes on the snake's head
 */
function drawEyes(ctx, points) {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const w = Math.max(...xs) - minX
  const h = Math.max(...ys) - minY
  const size = Math.min(w, h) * 0.22
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(minX + w * 0.2, minY + h * 0.25, size, size)
  ctx.fillRect(minX + w * 0.8 - size, minY + h * 0.25, size, size)
}

/**
 * Draws all obstacles. "scale" turns game pixels (700 px wide) into canvas
 * pixels.
 */
export function drawObstacles(ctx, rawParts, scale = 1) {
  if (!rawParts || rawParts.length === 0) {
    return
  }
  rawParts.map(normalizePart).forEach((part) => {
    const points = part.vertices.map(({ x, y }) => ({
      x: x * scale,
      y: y * scale
    }))
    ctx.beginPath()
    points.forEach(({ x, y }, i) => {
      if (i === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    })
    ctx.closePath()
    ctx.fillStyle = getColor(part.type)
    ctx.fill()

    if (part.type === 'snake' && part.index === 0) {
      drawEyes(ctx, points)
    }
  })
}
