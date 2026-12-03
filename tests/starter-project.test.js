import test from 'node:test'
import assert from 'node:assert/strict'
import { createStarterProject } from '../src/features/town/data/createStarterProject.js'
import { getAssetFootprint } from '../src/engine/grid/model.js'

const assets = [
  { id: 'grass', widthPx: 64, heightPx: 64, category: 'tiles', preferredLayer: 1, renderMode: 'ground' },
  { id: 'road', widthPx: 64, heightPx: 64, category: 'roads', preferredLayer: 1, renderMode: 'ground' },
  { id: 'sidewalk', widthPx: 64, heightPx: 64, category: 'tiles', preferredLayer: 1, renderMode: 'ground' },
  { id: 'intersection', widthPx: 128, heightPx: 128, category: 'roads', preferredLayer: 1, renderMode: 'ground' },
  { id: 'house-one', widthPx: 192, heightPx: 224, category: 'buildings', preferredLayer: 2, renderMode: 'sprite' },
  { id: 'person-one', widthPx: 64, heightPx: 96, category: 'characters', preferredLayer: 3, renderMode: 'sprite' },
]

test('seeds a complete 26 by 26 layer-one baseplate', () => {
  const project = createStarterProject({ assets, buildings: [], npcs: [] })
  const occupied = new Set()
  for (const placement of project.placements.filter((item) => item.layer === 1)) {
    const footprint = getAssetFootprint(project.assets.find((item) => item.id === placement.assetId))
    for (let y = placement.y; y < placement.y + footprint.rows; y++) {
      for (let x = placement.x; x < placement.x + footprint.columns; x++) occupied.add(`${x},${y}`)
    }
  }
  assert.equal(project.map.widthTiles, 26)
  assert.equal(project.map.heightTiles, 26)
  assert.equal(project.map.tileSizePx, 64)
  assert.equal(occupied.size, 26 * 26)
})

test('keeps the supplied buildings and places supplied characters at fixed map coordinates', () => {
  const buildings = [{ id: 'house-one', x: 4, y: 6 }]
  const npcs = [{ id: 'person-one', name: 'Mica' }, { id: 'person-one', name: 'Tala' }]
  const first = createStarterProject({ assets, buildings, npcs })
  const second = createStarterProject({ assets, buildings, npcs })
  assert.deepEqual(first.placements.filter((p) => p.layer === 2).map(({ assetId, x, y }) => ({ assetId, x, y })), [
    { assetId: 'house-one', x: 4, y: 6 },
  ])
  assert.deepEqual(first.placements.filter((p) => p.layer === 3), second.placements.filter((p) => p.layer === 3))
  assert.equal(first.placements.filter((p) => p.layer === 3).length, 2)
})
