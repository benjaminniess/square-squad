import { describe, it, expect } from 'vitest'
import {
  drawObstacles,
  getColor,
  normalizePart,
  COLORS,
  PALETTE,
  DEFAULT_COLOR
} from '../src/obstacle-style.js'

function fakeContext() {
  const calls = []
  return new Proxy(
    { calls },
    {
      get(target, key) {
        if (key in target) return target[key]
        return (...args) => calls.push([key, ...args])
      },
      set(target, key, value) {
        calls.push(['set ' + String(key), value])
        return true
      }
    }
  )
}

const square = [
  { x: 10, y: 10 },
  { x: 40, y: 10 },
  { x: 40, y: 40 },
  { x: 10, y: 40 }
]

describe('Obstacle style', () => {
  it('gives every obstacle family a color of the game palette', () => {
    const palette = Object.values(PALETTE)
    ;[
      'ball',
      'missile',
      'press',
      'shrink',
      'propeller',
      'laser',
      'simple-hole',
      'floor',
      'rain',
      'snake',
      'space-invader'
    ].forEach((type) => {
      expect(palette).toContain(COLORS[type])
    })
    expect(getColor('something-new')).toBe(DEFAULT_COLOR)
  })

  it('still understands the old format (a plain list of corners)', () => {
    expect(normalizePart(square)).toEqual({
      type: null,
      index: 0,
      vertices: square
    })
  })

  it('draws one flat shape, without outline, scaled to the canvas', () => {
    const ctx = fakeContext()
    drawObstacles(ctx, [{ type: 'press', index: 0, vertices: square }], 0.5)
    expect(ctx.calls.filter((c) => c[0] === 'fill')).toHaveLength(1)
    expect(ctx.calls.filter((c) => c[0] === 'stroke')).toHaveLength(0)
    expect(ctx.calls).toContainEqual(['moveTo', 5, 5])
    expect(ctx.calls).toContainEqual(['set fillStyle', PALETTE.bottle])
  })

  it('only puts eyes on the head of the snake', () => {
    const head = fakeContext()
    drawObstacles(head, [{ type: 'snake', index: 0, vertices: square }])
    const body = fakeContext()
    drawObstacles(body, [{ type: 'snake', index: 3, vertices: square }])
    expect(head.calls.filter((c) => c[0] === 'fillRect')).toHaveLength(2)
    expect(body.calls.filter((c) => c[0] === 'fillRect')).toHaveLength(0)
  })

  it('does nothing without obstacles', () => {
    const ctx = fakeContext()
    drawObstacles(ctx, undefined)
    drawObstacles(ctx, [])
    expect(ctx.calls).toHaveLength(0)
  })
})
