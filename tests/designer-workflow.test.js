import test from 'node:test'
import assert from 'node:assert/strict'
import { createEditorHistory, editHistory, undoHistory, redoHistory } from '../src/engine/history/editorHistory.js'
import { movePlacement } from '../src/engine/grid/model.js'
import { serializeTownBackup, parseTownBackup } from '../src/services/mockBackend/townBackup.js'

const tree = { id: 'tree', name: 'Tree', src: 'data:image/svg+xml;base64,PHN2Zy8+', widthPx: 64, heightPx: 64, renderMode: 'sprite', category: 'decoration', preferredLayer: 2, custom: true }
const makeProject = (placements = []) => ({ schemaVersion: 2, map: { widthTiles: 4, heightTiles: 4, tileSizePx: 64 }, assets: [tree], placements })

test('moves a placement by tile while preserving its other properties', () => {
  const project = makeProject([{ id: 'tree-1', assetId: 'tree', layer: 2, x: 0, y: 1, offsetX: 3, offsetY: -2 }])
  const moved = movePlacement(project, 'tree-1', { x: 2, y: 1 })
  assert.deepEqual(moved.placements[0], { ...project.placements[0], x: 2, y: 1 })
  assert.equal(project.placements[0].x, 0)
})

test('rejects overlapping and out-of-bounds moves without changing the project', () => {
  const project = makeProject([
    { id: 'tree-1', assetId: 'tree', layer: 2, x: 0, y: 0 },
    { id: 'tree-2', assetId: 'tree', layer: 2, x: 2, y: 0 },
  ])
  assert.throws(() => movePlacement(project, 'tree-1', { x: 2, y: 0 }), /same-layer-overlap/)
  assert.throws(() => movePlacement(project, 'tree-1', { x: 4, y: 0 }), /out-of-bounds/)
  assert.equal(project.placements[0].x, 0)
})

test('undoes and redoes edits and drops redo after a new edit', () => {
  const original = makeProject()
  const first = { ...original, placements: [{ id: 'one', assetId: 'tree', layer: 2, x: 0, y: 0 }] }
  const second = { ...original, placements: [{ id: 'two', assetId: 'tree', layer: 2, x: 1, y: 0 }] }
  let history = editHistory(createEditorHistory(original), first)
  history = undoHistory(history)
  assert.equal(history.present, original)
  history = redoHistory(history)
  assert.equal(history.present, first)
  history = undoHistory(history)
  history = editHistory(history, second)
  assert.equal(history.future.length, 0)
  assert.equal(history.present, second)
})

test('groups continuous edits into one undo step and caps history at the configured limit', () => {
  const original = makeProject()
  const groupedOne = { ...original, map: { ...original.map, widthTiles: 5 } }
  const groupedTwo = { ...original, map: { ...original.map, widthTiles: 6 } }
  let history = editHistory(createEditorHistory(original), groupedOne, { groupId: 'scale-drag', limit: 2 })
  history = editHistory(history, groupedTwo, { groupId: 'scale-drag', limit: 2 })
  assert.equal(history.past.length, 1)
  assert.equal(undoHistory(history).present, original)
  history = editHistory(history, groupedOne, { limit: 2 })
  history = editHistory(history, groupedTwo, { limit: 2 })
  history = editHistory(history, original, { limit: 2 })
  assert.equal(history.past.length, 2)
})

test('backs up and restores the full town including imported image data', () => {
  const project = makeProject([{ id: 'tree-1', assetId: 'tree', layer: 2, x: 1, y: 2 }])
  const restored = parseTownBackup(serializeTownBackup(project))
  assert.deepEqual(restored, project)
})

test('rejects malformed backups, unsafe asset sources, and overlapping placements', () => {
  assert.throws(() => parseTownBackup('{broken json'), /valid JSON/)
  assert.throws(() => parseTownBackup(JSON.stringify({ format: 'other', version: 1, project: makeProject() })), /Brick Town backup/)
  const unsafe = makeProject()
  unsafe.assets = [{ ...tree, src: 'javascript:alert(1)' }]
  assert.throws(() => parseTownBackup(serializeTownBackup(unsafe)), /asset image/)
  const overlapping = makeProject([
    { id: 'tree-1', assetId: 'tree', layer: 2, x: 0, y: 0 },
    { id: 'tree-2', assetId: 'tree', layer: 2, x: 0, y: 0 },
  ])
  assert.throws(() => parseTownBackup(serializeTownBackup(overlapping)), /same-layer-overlap/)
})
