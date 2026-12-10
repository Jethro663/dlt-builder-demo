import { getAssetFootprint } from '../grid/model.js'
import { drawGroundTile, tileScreenPosition } from './isometric.js'
import { GRASS_VARIANT_SOURCES } from '../../features/assets/library.js'
import { forEachVergeCell, intersectsRect, visibleTileRange, visibleWorldRect } from '../../features/town/canvasRendering.js'

const imageCache = new Map()
const projectRenderCache = new WeakMap()
const GRASS_VERGE_WIDTH = 1
function imageFor(asset) {
  if (!asset?.src) return null
  if (!imageCache.has(asset.src)) {
    const image = new Image()
    image.onload = () => window.dispatchEvent(new Event('brick-town-assets-ready'))
    image.src = asset.src
    imageCache.set(asset.src, image)
  }
  const image = imageCache.get(asset.src)
  return image.complete && image.naturalWidth ? image : null
}

export function mapViewport(map, width, height, zoomFactor = 1, includeGrassVerge = true) {
  const verge = includeGrassVerge ? GRASS_VERGE_WIDTH * 2 : 0
  const fitWidth = (map.widthTiles + map.heightTiles + verge * 2) * 32
  const fitHeight = (map.widthTiles + map.heightTiles + verge * 2) * 16 + 32
  const contentHeight = (map.widthTiles + map.heightTiles) * 16 + 32
  const fitZoom = Math.min(1, (width - 40) / fitWidth, (height - 100) / fitHeight)
  const fittedZoom = Math.max(0.1, Math.min(3, fitZoom * Math.max(0.5, Math.min(2.5, zoomFactor))))
  const originX = width / (2 * fittedZoom) - (map.widthTiles - map.heightTiles) * 16 - 16
  const originY = (height / fittedZoom - contentHeight) / 2 - 22
  return { zoom: fittedZoom, originX, originY }
}

function displaySize(asset) {
  const scale = Number.isFinite(asset.scale) && asset.scale > 0 ? asset.scale : 1
  return { width: asset.displayWidthPx || asset.widthPx * scale, height: asset.displayHeightPx || asset.heightPx * scale }
}

function spriteAnchor(placement, asset, originX, originY) {
  const footprint = getAssetFootprint(asset)
  const position = tileScreenPosition(placement.x + (footprint.columns - 1) / 2, placement.y + (footprint.rows - 1) / 2, originX, originY)
  return { x: position.x + 32 + (placement.offsetX || 0), y: position.y + 16 + (placement.offsetY || 0) }
}

function grassVergeOutline(map, originX, originY) {
  const corners = [
    tileScreenPosition(-1, -1, originX, originY),
    tileScreenPosition(map.widthTiles, -1, originX, originY),
    tileScreenPosition(map.widthTiles, map.heightTiles, originX, originY),
    tileScreenPosition(-1, map.heightTiles, originX, originY),
  ].map((point, index) => {
    if (index === 0) return { x: point.x + 32, y: point.y }
    if (index === 1) return { x: point.x + 64, y: point.y + 16 }
    if (index === 2) return { x: point.x + 32, y: point.y + 32 }
    return { x: point.x, y: point.y + 16 }
  })
  const outline = []
  for (let side = 0; side < corners.length; side++) {
    const start = corners[side]
    const end = corners[(side + 1) % corners.length]
    const dx = end.x - start.x
    const dy = end.y - start.y
    const length = Math.hypot(dx, dy)
    const segments = Math.max(1, Math.ceil(length / 24))
    for (let segment = 0; segment < segments; segment++) {
      const progress = segment / segments
      const seed = Math.sin((side + 1) * 127.1 + (segment + 1) * 311.7) * 43758.5453
      const variation = (seed - Math.floor(seed) - 0.5) * 7
      outline.push({
        x: start.x + dx * progress - (dy / length) * variation,
        y: start.y + dy * progress + (dx / length) * variation,
      })
    }
  }
  return outline
}

function traceGrassVerge(context, outline) {
  context.beginPath()
  const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
  const start = midpoint(outline.at(-1), outline[0])
  context.moveTo(start.x, start.y)
  for (let index = 0; index < outline.length; index++) {
    const current = outline[index]
    const next = outline[(index + 1) % outline.length]
    const end = midpoint(current, next)
    context.quadraticCurveTo(current.x, current.y, end.x, end.y)
  }
  context.closePath()
}

function drawGrassVerge(context, project, assets, originX, originY, visibleRect) {
  const outline = grassVergeOutline(project.map, originX, originY)
  const grass = assets.get('grass')
  const image = grass?.renderMode === 'ground' ? imageFor(grass) : null

  context.save()
  context.shadowColor = 'rgba(33,54,42,.16)'
  context.shadowBlur = 10
  context.shadowOffsetY = 4
  context.fillStyle = '#91d65b'
  traceGrassVerge(context, outline)
  context.fill()
  context.restore()

  context.save()
  context.fillStyle = '#91d65b'
  traceGrassVerge(context, outline)
  context.fill()
  if (image) {
    traceGrassVerge(context, outline)
    context.clip()
    forEachVergeCell(project.map.widthTiles, project.map.heightTiles, (x, y) => {
      const point = tileScreenPosition(x, y, originX, originY)
      if (!intersectsRect({ left: point.x, top: point.y, right: point.x + 64, bottom: point.y + 32 }, visibleRect)) return
      drawGroundTile(context, image, point.x, point.y, grass.widthPx, grass.heightPx)
    })
  }
  context.restore()
}

function projectRenderData(project) {
  const cached = projectRenderCache.get(project)
  if (cached) return cached

  const assets = new Map(project.assets.map((asset) => [asset.id, asset]))
  const placementsByLayer = new Map([[1, []], [2, []], [3, []]])
  const layerOneByCell = new Map()
  let maxLayerOneColumns = 1
  let maxLayerOneRows = 1
  const terrainAt = new Map()
  const width = project.map.widthTiles
  const height = project.map.heightTiles
  for (let y = -GRASS_VERGE_WIDTH; y < height + GRASS_VERGE_WIDTH; y++) {
    for (let x = -GRASS_VERGE_WIDTH; x < width + GRASS_VERGE_WIDTH; x++) {
      if (x < 0 || x >= width || y < 0 || y >= height) terrainAt.set(`${x},${y}`, 'grass')
    }
  }
  for (const placement of project.placements) {
    placementsByLayer.get(placement.layer)?.push(placement)
    if (placement.layer !== 1) continue
    const asset = assets.get(placement.assetId)
    if (!asset) continue
    const footprint = getAssetFootprint(asset)
    layerOneByCell.set(placement.y * width + placement.x, placement)
    const size = displaySize(asset)
    maxLayerOneColumns = Math.max(maxLayerOneColumns, footprint.columns, Math.ceil(size.width / 32))
    maxLayerOneRows = Math.max(maxLayerOneRows, footprint.rows, Math.ceil(size.height / 16))
    if (asset.renderMode !== 'ground') continue
    const terrain = asset.terrainType || asset.id
    for (let y = placement.y; y < placement.y + footprint.rows; y++) {
      for (let x = placement.x; x < placement.x + footprint.columns; x++) terrainAt.set(`${x},${y}`, terrain)
    }
  }

  for (const placements of placementsByLayer.values()) placements.sort((a, b) => (a.x + a.y) - (b.x + b.y))

  const grassVariants = new Map()
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const key = `${x},${y}`
      if (terrainAt.get(key) !== 'grass') continue
      const seed = Math.sin((x + 1) * 127.1 + (y + 1) * 311.7) * 43758.5453
      let variant = Math.floor((seed - Math.floor(seed)) * GRASS_VARIANT_SOURCES.length)
      const previous = [grassVariants.get(`${x - 1},${y}`), grassVariants.get(`${x},${y - 1}`)]
      for (let attempts = 0; previous.includes(variant) && attempts < GRASS_VARIANT_SOURCES.length; attempts++) {
        variant = (variant + 1) % GRASS_VARIANT_SOURCES.length
      }
      grassVariants.set(key, variant)
    }
  }

  const transitions = []
  for (const [cell, terrain] of terrainAt) {
    const [x, y] = cell.split(',').map(Number)
    if (terrainAt.has(`${x + 1},${y}`) && terrainAt.get(`${x + 1},${y}`) !== terrain) transitions.push({ x, y, edge: 'right' })
    if (terrainAt.has(`${x},${y + 1}`) && terrainAt.get(`${x},${y + 1}`) !== terrain) transitions.push({ x, y, edge: 'bottom' })
  }

  const data = { assets, placementsByLayer, layerOneByCell, maxLayerOneColumns, maxLayerOneRows, grassVariants, transitions }
  projectRenderCache.set(project, data)
  return data
}

function drawTerrainTransitions(context, transitions, originX, originY, visibleRect) {
  context.save()
  context.strokeStyle = 'rgba(50,62,76,.22)'
  context.lineWidth = 1.25
  context.beginPath()
  for (const { x, y, edge } of transitions) {
    const point = tileScreenPosition(x, y, originX, originY)
    if (edge === 'right') {
      if (!intersectsRect({ left: point.x + 31, top: point.y + 15, right: point.x + 65, bottom: point.y + 33 }, visibleRect)) continue
      context.moveTo(point.x + 64, point.y + 16)
      context.lineTo(point.x + 32, point.y + 32)
    } else {
      if (!intersectsRect({ left: point.x - 1, top: point.y + 15, right: point.x + 33, bottom: point.y + 33 }, visibleRect)) continue
      context.moveTo(point.x + 32, point.y + 32)
      context.lineTo(point.x, point.y + 16)
    }
  }
  context.stroke()
  context.restore()
}

function drawProceduralSky(context, width, height, pan) {
  const sky = context.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, '#8ed5f5')
  sky.addColorStop(0.72, '#c5edff')
  sky.addColorStop(1, '#e6f7ff')
  context.fillStyle = sky
  context.fillRect(0, 0, width, height)

  // Repeat soft cloud shapes across the viewport so camera panning never exposes a blank edge.
  const spacing = 250
  const drift = ((pan.x * 0.035) % spacing + spacing) % spacing
  context.save()
  context.fillStyle = 'rgba(255,255,255,.42)'
  for (let column = -1; column <= Math.ceil(width / spacing) + 1; column++) {
    const x = column * spacing - drift + 42
    const y = 34 + ((column * 47 % 83) + 83) % 83
    const scale = 0.72 + ((column * 13 % 30) + 30) % 30 / 100
    context.beginPath()
    context.ellipse(x, y, 38 * scale, 10 * scale, 0, 0, Math.PI * 2)
    context.ellipse(x - 18 * scale, y + 1, 17 * scale, 8 * scale, 0, 0, Math.PI * 2)
    context.ellipse(x + 16 * scale, y - 4, 21 * scale, 11 * scale, 0, 0, Math.PI * 2)
    context.fill()
  }
  context.restore()
}

export function drawTown(context, project, options = {}) {
  const { width, height, layers = [1, 2, 3], showGrid = false, selectedId = null, placementPreview = null, zoomFactor = 1, pan = { x: 0, y: 0 } } = options
  context.clearRect(0, 0, width, height)
  drawProceduralSky(context, width, height, pan)
  const { zoom, originX, originY } = mapViewport(project.map, width, height, zoomFactor, layers.includes(1))
  const visibleRect = visibleWorldRect(width, height, zoom, pan, 22)
  context.save()
  context.scale(zoom, zoom)
  context.translate(pan.x / zoom, pan.y / zoom)
  context.translate(0, 22)
  const { assets, placementsByLayer, layerOneByCell, maxLayerOneColumns, maxLayerOneRows, grassVariants, transitions } = projectRenderData(project)
  const grassImages = layers.includes(1) ? GRASS_VARIANT_SOURCES.map((src) => imageFor({ src })) : []
  if (layers.includes(1)) drawGrassVerge(context, project, assets, originX, originY, visibleRect)
  const visibleTiles = visibleTileRange(visibleRect, originX, originY, project.map.widthTiles, project.map.heightTiles)
  const layerOneCandidates = []
  for (let y = Math.max(0, visibleTiles.minY - maxLayerOneRows); y <= Math.min(project.map.heightTiles - 1, visibleTiles.maxY + maxLayerOneRows); y++) {
    for (let x = Math.max(0, visibleTiles.minX - maxLayerOneColumns); x <= Math.min(project.map.widthTiles - 1, visibleTiles.maxX + maxLayerOneColumns); x++) {
      const placement = layerOneByCell.get(y * project.map.widthTiles + x)
      if (placement) layerOneCandidates.push(placement)
    }
  }
  layerOneCandidates.sort((a, b) => (a.x + a.y) - (b.x + b.y))
  for (const placement of layerOneCandidates) {
    const asset = assets.get(placement.assetId)
    if (!asset || !layers.includes(1)) continue
    const image = imageFor(asset)
    if (!image) continue
    const { x, y } = tileScreenPosition(placement.x, placement.y, originX, originY)
    if (asset.renderMode === 'ground') {
      const drawX = x + placement.offsetX
      const drawY = y + placement.offsetY
      const groundRect = { left: drawX + 32 - asset.heightPx / 2, top: drawY, right: drawX + 32 + asset.widthPx / 2, bottom: drawY + (asset.widthPx + asset.heightPx) / 4 }
      if (!intersectsRect(groundRect, visibleRect)) continue
      const variantIndex = asset.terrainType === 'grass' ? grassVariants.get(`${placement.x},${placement.y}`) : undefined
      const groundImage = variantIndex === undefined ? image : grassImages[variantIndex] || image
      drawGroundTile(context, groundImage, drawX, drawY, asset.widthPx, asset.heightPx)
    }
    else {
      const size = displaySize(asset)
      const anchor = spriteAnchor(placement, asset, originX, originY)
      if (!intersectsRect({ left: anchor.x - size.width / 2, top: anchor.y - size.height, right: anchor.x + size.width / 2, bottom: anchor.y }, visibleRect)) continue
      context.drawImage(image, anchor.x - size.width / 2, anchor.y - size.height, size.width, size.height)
    }
  }
  if (layers.includes(1)) drawTerrainTransitions(context, transitions, originX, originY, visibleRect)
  if (showGrid) {
    context.strokeStyle = 'rgba(39,66,77,.23)'
    context.lineWidth = 1
    for (let y = visibleTiles.minY; y <= visibleTiles.maxY; y++) for (let x = visibleTiles.minX; x <= visibleTiles.maxX; x++) {
      const p = tileScreenPosition(x, y, originX, originY)
      if (!intersectsRect({ left: p.x, top: p.y, right: p.x + 64, bottom: p.y + 32 }, visibleRect)) continue
      context.beginPath(); context.moveTo(p.x + 32, p.y); context.lineTo(p.x + 64, p.y + 16); context.lineTo(p.x + 32, p.y + 32); context.lineTo(p.x, p.y + 16); context.closePath(); context.stroke()
    }
  }
  for (const layer of [2, 3]) {
    if (!layers.includes(layer)) continue
    for (const placement of placementsByLayer.get(layer)) {
      const asset = assets.get(placement.assetId)
      const image = imageFor(asset)
      if (!asset || !image) continue
      const size = displaySize(asset)
      const { x, y } = tileScreenPosition(placement.x, placement.y, originX, originY)
      const anchor = spriteAnchor(placement, asset, originX, originY)
      const drawX = anchor.x - size.width / 2
      const drawY = anchor.y - size.height
      if (!intersectsRect({ left: drawX, top: drawY, right: drawX + size.width, bottom: drawY + size.height }, visibleRect)) continue
      context.drawImage(image, drawX, drawY, size.width, size.height)
      if (placement.id === selectedId) {
        context.strokeStyle = '#ffc83d'; context.lineWidth = 3
        context.strokeRect(drawX, drawY, size.width, size.height)
      }
      if (placement.label) {
        context.font = '600 12px system-ui'; context.textAlign = 'center'; context.fillStyle = '#263345'
        context.fillText(placement.label, x + 32 + placement.offsetX, drawY - 3 + placement.offsetY)
      }
    }
  }
  if (placementPreview) {
    const asset = assets.get(placementPreview.assetId)
    const image = imageFor(asset)
    if (asset && image) {
      const { x, y } = tileScreenPosition(placementPreview.x, placementPreview.y, originX, originY)
      context.globalAlpha = 0.65
      const size = displaySize(asset)
      if (asset.renderMode === 'ground') drawGroundTile(context, image, x + placementPreview.offsetX, y + placementPreview.offsetY, asset.widthPx, asset.heightPx)
      else {
        const anchor = spriteAnchor(placementPreview, asset, originX, originY)
        context.drawImage(image, anchor.x - size.width / 2, anchor.y - size.height, size.width, size.height)
      }
      context.globalAlpha = 1
      if (placementPreview.invalid) {
        context.save()
        context.globalAlpha = 0.32
        context.fillStyle = '#e43c3c'
        context.strokeStyle = '#c92332'
        context.lineWidth = 3
        if (asset.renderMode === 'ground') {
          const footprint = getAssetFootprint(asset)
          const { x, y } = tileScreenPosition(placementPreview.x, placementPreview.y, originX, originY)
          context.beginPath()
          context.moveTo(x + 32, y)
          context.lineTo(x + 32 + footprint.columns * 32, y + footprint.columns * 16)
          context.lineTo(x + 32 + (footprint.columns - footprint.rows) * 32, y + (footprint.columns + footprint.rows) * 16)
          context.lineTo(x + 32 - footprint.rows * 32, y + footprint.rows * 16)
          context.closePath()
          context.fill(); context.stroke()
        } else {
          const size = displaySize(asset)
          const anchor = spriteAnchor(placementPreview, asset, originX, originY)
          context.fillRect(anchor.x - size.width / 2, anchor.y - size.height, size.width, size.height)
          context.strokeRect(anchor.x - size.width / 2, anchor.y - size.height, size.width, size.height)
        }
        context.restore()
      }
    }
  }
  context.restore()
}

export function hitTestPlacement(project, point, visibleLayers = [1, 2, 3]) {
  const assets = new Map(project.assets.map((asset) => [asset.id, asset]))
  return [...project.placements].reverse().find((placement) => {
    if (!visibleLayers.includes(placement.layer)) return false
    const asset = assets.get(placement.assetId)
    const footprint = getAssetFootprint(asset)
    return point.x >= placement.x && point.x < placement.x + footprint.columns && point.y >= placement.y && point.y < placement.y + footprint.rows
  }) ?? null
}

export function hitTestAtScreen(project, point, originX, originY, visibleLayers = [1, 2, 3]) {
  const assets = new Map(project.assets.map((asset) => [asset.id, asset]))
  for (const layer of [3, 2]) {
    if (!visibleLayers.includes(layer)) continue
    const sorted = project.placements.filter((item) => item.layer === layer).sort((a, b) => (a.x + a.y) - (b.x + b.y))
    for (const placement of sorted.reverse()) {
      const asset = assets.get(placement.assetId)
      if (!asset || asset.renderMode === 'ground') continue
      const size = displaySize(asset)
      const anchor = spriteAnchor(placement, asset, originX, originY)
      if (point.x >= anchor.x - size.width / 2 && point.x <= anchor.x + size.width / 2 && point.y >= anchor.y - size.height && point.y <= anchor.y) return placement
    }
  }
  return null
}
