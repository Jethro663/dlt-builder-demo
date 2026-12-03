import test from 'node:test'
import assert from 'node:assert/strict'
import { getAssetFootprint, getPlacementError, getVisibleLayers, expandMap, resizeMap, paintLayerOne, tryResizeMap } from '../src/engine/grid/model.js'

const asset = (id, widthPx, heightPx, locked = false) => ({ id, widthPx, heightPx, locked })
const project = (placements = [], assets = [asset('tile', 64, 64)]) => ({
  schemaVersion: 1,
  map: { widthTiles: 3, heightTiles: 3, tileSizePx: 64 },
  assets,
  placements,
})

test('computes tile footprints from source pixels', () => {
  assert.deepEqual(getAssetFootprint(asset('single', 64, 64)), { columns: 1, rows: 1 })
  assert.deepEqual(getAssetFootprint(asset('road', 128, 64)), { columns: 2, rows: 1 })
  assert.deepEqual(getAssetFootprint(asset('crossing', 128, 128)), { columns: 2, rows: 2 })
})

test('allows a different layer to occupy the same cell', () => {
  const state = project([{ id: 'ground-1', assetId: 'tile', layer: 1, x: 1, y: 1 }])
  assert.equal(getPlacementError(state, { assetId: 'tile', layer: 2, x: 1, y: 1 }), null)
})

test('rejects any same-layer overlap across a multi-tile footprint', () => {
  const state = project([{ id: 'used', assetId: 'tile', layer: 2, x: 2, y: 1 }], [asset('tile', 64, 64), asset('wide', 128, 64)])
  assert.equal(getPlacementError(state, { assetId: 'wide', layer: 2, x: 1, y: 1 }), 'same-layer-overlap')
})

test('rejects placements that exceed map bounds', () => {
  const state = project([], [asset('wide', 128, 64)])
  assert.equal(getPlacementError(state, { assetId: 'wide', layer: 1, x: 2, y: 0 }), 'out-of-bounds')
})

test('exposes only valid all/layer filters', () => {
  assert.deepEqual(getVisibleLayers('all'), [1, 2, 3])
  assert.deepEqual(getVisibleLayers(2), [2])
})

test('expands a map without relocating existing placements', () => {
  const state = project([{ id: 'kept', assetId: 'tile', layer: 1, x: 2, y: 2 }])
  const expanded = expandMap(state, { addColumns: 2, addRows: 1 })
  assert.deepEqual(expanded.map, { widthTiles: 5, heightTiles: 4, tileSizePx: 64 })
  assert.deepEqual(expanded.placements, state.placements)
  assert.equal(expandMap(state, { addColumns: -1, addRows: 0 }).map.widthTiles, 3)
})

test('shrinks rows and columns while retaining a fully covered baseplate', () => {
  const assets = [asset('grass', 64, 64, true), asset('road', 64, 64, true)]
  const placements = Array.from({ length: 9 }, (_, index) => ({ id: `grass-${index % 3}-${Math.floor(index / 3)}`, assetId: 'grass', layer: 1, x: index % 3, y: Math.floor(index / 3), locked: true }))
  const state = project(placements, assets)
  const shrunk = resizeMap(state, { widthTiles: 2, heightTiles: 3 })
  assert.deepEqual(shrunk.map, { widthTiles: 2, heightTiles: 3, tileSizePx: 64 })
  assert.equal(shrunk.placements.filter((item) => item.layer === 1).length, 6)
  assert.ok(shrunk.placements.every((item) => item.x < 2 && item.y < 3))
})

test('blocks shrinking past a non-baseplate placement and preserves it', () => {
  const assets = [asset('grass', 64, 64, true), asset('building', 128, 128)]
  const state = project([{ id: 'building', assetId: 'building', layer: 2, x: 2, y: 1 }], assets)
  assert.throws(() => resizeMap(state, { widthTiles: 3, heightTiles: 3 }), /placed-assets-outside-map/)
  assert.equal(state.placements[0].x, 2)
})

test('returns a handled resize result so UI state updates do not throw asynchronously', () => {
  const state = project([{ id: 'building', assetId: 'building', label: 'Library', layer: 2, x: 2, y: 1 }], [asset('grass', 64, 64, true), asset('building', 128, 128)])
  assert.deepEqual(tryResizeMap(state, { widthTiles: 3, heightTiles: 3 }), { project: null, error: 'placed-assets-outside-map', clipped: ['Library'] })
})

test('replaces layer-one tiles and fills the rest of a replaced multi-tile base asset', () => {
  const assets = [asset('grass', 64, 64, true), asset('road', 64, 64, true), asset('intersection', 128, 128, true)].map((item) => ({ ...item, renderMode: 'ground' }))
  const placements = Array.from({ length: 9 }, (_, index) => ({ id: `grass-${index % 3}-${Math.floor(index / 3)}`, assetId: 'grass', layer: 1, x: index % 3, y: Math.floor(index / 3), locked: true }))
  let state = paintLayerOne(project(placements, assets), { id: 'crossing', assetId: 'intersection', layer: 1, x: 0, y: 0 })
  state = paintLayerOne(state, { id: 'road-center', assetId: 'road', layer: 1, x: 0, y: 0 })
  const cells = new Set()
  for (const item of state.placements.filter((placement) => placement.layer === 1)) {
    const footprint = getAssetFootprint(assets.find((candidate) => candidate.id === item.assetId))
    for (let y = item.y; y < item.y + footprint.rows; y++) for (let x = item.x; x < item.x + footprint.columns; x++) cells.add(`${x},${y}`)
  }
  assert.equal(cells.size, 9)
  assert.equal(state.placements.find((item) => item.id === 'road-center')?.assetId, 'road')
  assert.equal(state.placements.filter((item) => item.assetId === 'grass').length, 8)
})
