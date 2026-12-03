export const TILE_SIZE_PX = 64
export const PROJECT_LAYERS = Object.freeze([1, 2, 3])

export function getAssetFootprint(asset) {
  const scale = Number.isFinite(asset?.scale) && asset.scale > 0 ? asset.scale : 1
  const width = Math.max(1, Number(asset?.displayWidthPx) || Number(asset?.widthPx) * scale || TILE_SIZE_PX)
  const height = Math.max(1, Number(asset?.displayHeightPx) || Number(asset?.heightPx) * scale || TILE_SIZE_PX)
  return {
    columns: Math.max(1, Math.ceil(width / TILE_SIZE_PX)),
    rows: Math.max(1, Math.ceil(height / TILE_SIZE_PX)),
  }
}

function occupiedCells(placement, asset) {
  const footprint = getAssetFootprint(asset)
  const cells = new Set()
  for (let y = placement.y; y < placement.y + footprint.rows; y++) {
    for (let x = placement.x; x < placement.x + footprint.columns; x++) cells.add(`${x},${y}`)
  }
  return cells
}

export function getPlacementError(project, candidate) {
  const asset = project.assets.find((item) => item.id === candidate.assetId)
  if (!asset) return 'unknown-asset'
  if (!PROJECT_LAYERS.includes(candidate.layer) || !Number.isInteger(candidate.x) || !Number.isInteger(candidate.y) || candidate.x < 0 || candidate.y < 0) return 'invalid-placement'
  if (!Number.isInteger(candidate.offsetX ?? 0) || !Number.isInteger(candidate.offsetY ?? 0)) return 'invalid-offset'

  const { columns, rows } = getAssetFootprint(asset)
  if (candidate.x + columns > project.map.widthTiles || candidate.y + rows > project.map.heightTiles) return 'out-of-bounds'

  const targetCells = occupiedCells(candidate, asset)
  for (const placement of project.placements) {
    if (placement.layer !== candidate.layer) continue
    const otherAsset = project.assets.find((item) => item.id === placement.assetId)
    if (!otherAsset) continue
    const otherCells = occupiedCells(placement, otherAsset)
    if ([...targetCells].some((cell) => otherCells.has(cell))) return 'same-layer-overlap'
  }
  return null
}

export function movePlacement(project, placementId, point) {
  const current = project.placements.find((placement) => placement.id === placementId)
  if (!current) throw new RangeError('unknown-placement')
  if (current.locked || current.layer === 1) throw new RangeError('locked-placement')
  const candidate = { ...current, x: point.x, y: point.y }
  const withoutCurrent = { ...project, placements: project.placements.filter((placement) => placement.id !== placementId) }
  const error = getPlacementError(withoutCurrent, candidate)
  if (error) throw new RangeError(error)
  if (candidate.x === current.x && candidate.y === current.y) return project
  return { ...project, placements: project.placements.map((placement) => placement.id === placementId ? candidate : placement) }
}

export function getVisibleLayers(selection) {
  if (selection === 'all') return [...PROJECT_LAYERS]
  const layer = Number(selection)
  return PROJECT_LAYERS.includes(layer) ? [layer] : []
}

export function expandMap(project, { addColumns = 0, addRows = 0 } = {}) {
  const columns = Math.max(0, Math.floor(Number(addColumns) || 0))
  const rows = Math.max(0, Math.floor(Number(addRows) || 0))
  return {
    ...project,
    map: {
      ...project.map,
      widthTiles: project.map.widthTiles + columns,
      heightTiles: project.map.heightTiles + rows,
      tileSizePx: TILE_SIZE_PX,
    },
  }
}

function placementFits(project, placement, widthTiles, heightTiles) {
  const asset = project.assets.find((item) => item.id === placement.assetId)
  const footprint = getAssetFootprint(asset)
  return placement.x + footprint.columns <= widthTiles && placement.y + footprint.rows <= heightTiles
}

function cellsFor(placement, asset) {
  const footprint = getAssetFootprint(asset)
  const cells = []
  for (let y = placement.y; y < placement.y + footprint.rows; y++) {
    for (let x = placement.x; x < placement.x + footprint.columns; x++) cells.push([x, y])
  }
  return cells
}

export function resizeMap(project, { widthTiles, heightTiles }, { grassAssetId = 'grass' } = {}) {
  const width = Math.max(1, Math.floor(Number(widthTiles) || 1))
  const height = Math.max(1, Math.floor(Number(heightTiles) || 1))
  if (width > project.map.widthTiles || height > project.map.heightTiles) {
    return expandMap(project, { addColumns: Math.max(0, width - project.map.widthTiles), addRows: Math.max(0, height - project.map.heightTiles) })
  }
  const clippedAssets = project.placements.filter((placement) => placement.layer > 1 && !placementFits(project, placement, width, height))
  if (clippedAssets.length) {
    const error = new RangeError('placed-assets-outside-map')
    error.clipped = clippedAssets.map((placement) => placement.label || project.assets.find((asset) => asset.id === placement.assetId)?.name || placement.id)
    throw error
  }

  const layerOne = project.placements.filter((placement) => placement.layer === 1 && placementFits(project, placement, width, height))
  const otherLayers = project.placements.filter((placement) => placement.layer !== 1)
  const resized = { ...project, map: { ...project.map, widthTiles: width, heightTiles: height, tileSizePx: TILE_SIZE_PX }, placements: [...otherLayers, ...layerOne] }
  const grass = project.assets.find((asset) => asset.id === grassAssetId)
  if (!grass) throw new RangeError('missing-grass-asset')
  const covered = new Set()
  for (const placement of layerOne) {
    const asset = project.assets.find((item) => item.id === placement.assetId)
    for (const [x, y] of cellsFor(placement, asset)) covered.add(`${x},${y}`)
  }
  const refill = []
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (covered.has(`${x},${y}`)) continue
    refill.push({ id: `${grassAssetId}-${x}-${y}`, assetId: grassAssetId, layer: 1, x, y, offsetX: 0, offsetY: 0, locked: true })
  }
  return { ...resized, placements: [...resized.placements, ...refill] }
}

export function tryResizeMap(project, dimensions, options) {
  try {
    return { project: resizeMap(project, dimensions, options), error: null }
  } catch (error) {
    return { project: null, error: error.message || 'resize-failed', clipped: error.clipped || [] }
  }
}

export function paintLayerOne(project, candidate, { grassAssetId = 'grass' } = {}) {
  const asset = project.assets.find((item) => item.id === candidate.assetId)
  if (!asset) throw new RangeError('unknown-asset')
  if (candidate.layer !== 1 || asset.renderMode !== 'ground') throw new RangeError('layer-one-needs-ground-asset')
  if (!Number.isInteger(candidate.x) || !Number.isInteger(candidate.y) || candidate.x < 0 || candidate.y < 0) throw new RangeError('invalid-placement')
  if (!Number.isInteger(candidate.offsetX ?? 0) || !Number.isInteger(candidate.offsetY ?? 0)) throw new RangeError('invalid-offset')
  const footprint = getAssetFootprint(asset)
  if (candidate.x + footprint.columns > project.map.widthTiles || candidate.y + footprint.rows > project.map.heightTiles) throw new RangeError('out-of-bounds')
  const painted = { ...candidate, offsetX: 0, offsetY: 0, locked: true }
  const base = project.placements.filter((placement) => placement.layer === 1 && placementFits(project, placement, project.map.widthTiles, project.map.heightTiles))
  const other = project.placements.filter((placement) => placement.layer !== 1)
  const targetCells = new Set(cellsFor(painted, asset).map(([x, y]) => `${x},${y}`))
  const keptBase = base.filter((placement) => {
    const occupied = cellsFor(placement, project.assets.find((item) => item.id === placement.assetId))
    return !occupied.some(([x, y]) => targetCells.has(`${x},${y}`))
  })
  const afterPaint = [...keptBase, painted]
  const covered = new Set()
  for (const placement of afterPaint) {
    const placedAsset = project.assets.find((item) => item.id === placement.assetId)
    for (const [x, y] of cellsFor(placement, placedAsset)) covered.add(`${x},${y}`)
  }
  const grass = project.assets.find((item) => item.id === grassAssetId)
  if (!grass) throw new RangeError('missing-grass-asset')
  const refill = []
  for (let y = 0; y < project.map.heightTiles; y++) for (let x = 0; x < project.map.widthTiles; x++) {
    if (!covered.has(`${x},${y}`)) refill.push({ id: `${grassAssetId}-${x}-${y}`, assetId: grassAssetId, layer: 1, x, y, offsetX: 0, offsetY: 0, locked: true })
  }
  return { ...project, placements: [...other, ...keptBase, painted, ...refill] }
}

export function canEditAsset(asset) {
  return !asset?.locked
}
