import test from 'node:test'
import assert from 'node:assert/strict'
import { parseSvgDimensions } from '../src/features/assets/importImage.js'
import { screenToTile, tileScreenPosition, viewportToWorld, panFromPointerDelta } from '../src/engine/renderer/isometric.js'
import { hitTestAtScreen, mapViewport } from '../src/engine/renderer/drawTown.js'
import { createSaveRequest, migrateTownPayload } from '../src/services/mockBackend/projectStore.js'
import { BUILTIN_ASSETS } from '../src/features/assets/library.js'

test('reads SVG pixel dimensions and falls back to viewBox', () => {
  assert.deepEqual(parseSvgDimensions('<svg width="128px" height="64px"/>'), { widthPx: 128, heightPx: 64 })
  assert.deepEqual(parseSvgDimensions('<svg viewBox="0 0 192 224"/>'), { widthPx: 192, heightPx: 224 })
  assert.throws(() => parseSvgDimensions('<svg/>'), /pixel width and height/)
})

test('keeps built-in SVG pixel dimensions exact', () => {
  assert.deepEqual(BUILTIN_ASSETS.map(({ id, widthPx, heightPx }) => [id, widthPx, heightPx]), [
    ['grass', 64, 64], ['road', 64, 64], ['sidewalk', 64, 64], ['intersection', 128, 128], ['flower-bed', 64, 64],
  ])
})

test('migrates older saved built-in dimensions while keeping user scale metadata', () => {
  const saved = { schemaVersion: 1, map: {}, placements: [], assets: [{ id: 'flower-bed', src: 'old.svg', widthPx: 128, heightPx: 128, scale: 1.25 }] }
  const migrated = migrateTownPayload(saved)
  assert.equal(migrated.schemaVersion, 2)
  assert.equal(migrated.assets[0].widthPx, 64)
  assert.equal(migrated.assets[0].heightPx, 64)
  assert.equal(migrated.assets[0].scale, 1.25)
})

test('isometric map coordinates round-trip cell centers', () => {
  const screen = tileScreenPosition(8, 3, 400, 180)
  const tile = screenToTile(screen.x + 32, screen.y + 16, 400, 180)
  assert.deepEqual(tile, { x: 8, y: 3 })
})

test('creates a clear backend-shaped save request for the mock adapter', () => {
  const payload = { schemaVersion: 1, map: { widthTiles: 26, heightTiles: 26 }, assets: [], placements: [] }
  assert.deepEqual(createSaveRequest(payload), { method: 'PUT', url: '/api/town/project', body: payload })
})

test('selects a sprite by its visible image bounds', () => {
  const project = { map: { widthTiles: 8, heightTiles: 8 }, assets: [{ id: 'house', widthPx: 192, heightPx: 224 }], placements: [{ id: 'placed-house', assetId: 'house', layer: 2, x: 2, y: 2 }] }
  assert.equal(hitTestAtScreen(project, { x: 20, y: 0 }, 0, 0, [1, 2, 3])?.id, 'placed-house')
})

test('supports centered zoom factors above and below the fitted map size', () => {
  const map = { widthTiles: 10, heightTiles: 10 }
  const fit = mapViewport(map, 800, 600)
  const zoomed = mapViewport(map, 800, 600, 2)
  const reduced = mapViewport(map, 800, 600, 0.5)
  assert.equal(zoomed.zoom, fit.zoom * 2)
  assert.equal(reduced.zoom, fit.zoom * 0.5)
  assert.equal(zoomed.originX + (map.widthTiles - map.heightTiles) * 16 + 16, 800 / (2 * zoomed.zoom))
})

test('maps pointer coordinates through camera pan and zoom', () => {
  assert.deepEqual(viewportToWorld(210, 180, { left: 100, top: 50 }, 2, { x: 10, y: -20 }), { x: 50, y: 75 })
})

test('pans camera by the held mouse drag distance', () => {
  assert.deepEqual(panFromPointerDelta({ x: 10, y: 20 }, { x: 100, y: 100 }, { x: 130, y: 90 }), { x: 40, y: 10 })
})
