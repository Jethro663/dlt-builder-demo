import test from 'node:test'
import assert from 'node:assert/strict'
import { canvasPixelRatio, createRenderScheduler, forEachVergeCell, intersectsRect, visibleTileRange, visibleWorldRect } from '../src/features/town/canvasRendering.js'
import { tileScreenPosition } from '../src/engine/renderer/isometric.js'

function fakeAnimationFrames() {
  let nextId = 1
  const callbacks = new Map()
  return {
    request(callback) {
      const id = nextId++
      callbacks.set(id, callback)
      return id
    },
    cancel(id) { callbacks.delete(id) },
    flush() {
      const pending = [...callbacks.values()]
      callbacks.clear()
      for (const callback of pending) callback()
    },
    get count() { return callbacks.size },
  }
}

test('coalesces render requests to one draw per animation frame', () => {
  const frames = fakeAnimationFrames()
  let draws = 0
  const scheduler = createRenderScheduler(() => { draws++ }, frames.request, frames.cancel)

  scheduler.request()
  scheduler.request()
  scheduler.request()
  assert.equal(frames.count, 1)
  assert.equal(draws, 0)

  frames.flush()
  assert.equal(draws, 1)
  scheduler.request()
  frames.flush()
  assert.equal(draws, 2)
})

test('cancels a queued render when the scheduler is disposed', () => {
  const frames = fakeAnimationFrames()
  let draws = 0
  const scheduler = createRenderScheduler(() => { draws++ }, frames.request, frames.cancel)

  scheduler.request()
  scheduler.cancel()
  frames.flush()

  assert.equal(frames.count, 0)
  assert.equal(draws, 0)
})

test('caps canvas pixel ratio at 2 when idle and 1 during gestures', () => {
  assert.equal(canvasPixelRatio(3, false), 2)
  assert.equal(canvasPixelRatio(3, true), 1)
  assert.equal(canvasPixelRatio(1, false), 1)
  assert.equal(canvasPixelRatio(0, false), 1)
})

test('calculates the world rectangle visible through the camera transform', () => {
  assert.deepEqual(visibleWorldRect(400, 300, 2, { x: 20, y: -10 }, 22), {
    left: -10,
    top: -17,
    right: 190,
    bottom: 133,
  })
})

test('detects on-screen rectangles while excluding fully off-screen rectangles', () => {
  const viewport = { left: 0, top: 0, right: 100, bottom: 100 }
  assert.equal(intersectsRect({ left: 99, top: 50, right: 110, bottom: 60 }, viewport), true)
  assert.equal(intersectsRect({ left: 101, top: 50, right: 110, bottom: 60 }, viewport), false)
})

test('visits only the perimeter cells when building the grass verge', () => {
  const cells = []
  forEachVergeCell(4, 3, (x, y) => cells.push(`${x},${y}`))
  assert.equal(cells.length, 2 * 4 + 2 * 3 + 4)
  assert.equal(new Set(cells).size, cells.length)
  assert.deepEqual(new Set(cells), new Set([
    '-1,-1', '0,-1', '1,-1', '2,-1', '3,-1', '4,-1',
    '-1,3', '0,3', '1,3', '2,3', '3,3', '4,3',
    '-1,0', '4,0', '-1,1', '4,1', '-1,2', '4,2',
  ]))
})

test('returns a map-clamped cell range covering the visible isometric region', () => {
  const target = tileScreenPosition(8, 5, 300, 120)
  const visible = { left: target.x + 25, top: target.y + 9, right: target.x + 39, bottom: target.y + 23 }
  const range = visibleTileRange(visible, 300, 120, 26, 26)
  assert.ok(range.minX <= 8 && range.maxX >= 8)
  assert.ok(range.minY <= 5 && range.maxY >= 5)
  assert.ok(range.minX >= 0 && range.minY >= 0)
  assert.ok(range.maxX < 26 && range.maxY < 26)
})
