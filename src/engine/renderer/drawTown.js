import { getAssetFootprint } from '../grid/model.js'
import { drawGroundTile, tileScreenPosition } from './isometric.js'

const imageCache = new Map()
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

export function mapViewport(map, width, height, zoomFactor = 1) {
  const pixelWidth = (map.widthTiles + map.heightTiles) * 32
  const pixelHeight = (map.widthTiles + map.heightTiles) * 16 + 32
  const fitZoom = Math.min(1, (width - 40) / pixelWidth, (height - 100) / pixelHeight)
  const fittedZoom = Math.max(0.1, Math.min(3, fitZoom * Math.max(0.5, Math.min(2.5, zoomFactor))))
  const originX = width / (2 * fittedZoom) - (map.widthTiles - map.heightTiles) * 16 - 16
  const originY = (height / fittedZoom - pixelHeight) / 2 - 22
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
  const { zoom, originX, originY } = mapViewport(project.map, width, height, zoomFactor)
  context.save()
  context.scale(zoom, zoom)
  context.translate(pan.x / zoom, pan.y / zoom)
  context.translate(0, 22)
  const assets = new Map(project.assets.map((asset) => [asset.id, asset]))
  const byLayer = new Map(project.placements.map((placement) => [placement.id, placement]))
  for (const placement of project.placements.filter((item) => item.layer === 1).sort((a, b) => (a.x + a.y) - (b.x + b.y))) {
    const asset = assets.get(placement.assetId)
    if (!asset || !layers.includes(1)) continue
    const image = imageFor(asset)
    if (!image) continue
    const { x, y } = tileScreenPosition(placement.x, placement.y, originX, originY)
    if (asset.renderMode === 'ground') drawGroundTile(context, image, x + placement.offsetX, y + placement.offsetY, asset.widthPx, asset.heightPx)
    else {
      const size = displaySize(asset)
      const anchor = spriteAnchor(placement, asset, originX, originY)
      context.drawImage(image, anchor.x - size.width / 2, anchor.y - size.height, size.width, size.height)
    }
  }
  if (showGrid) {
    context.strokeStyle = 'rgba(39,66,77,.23)'
    context.lineWidth = 1
    for (let y = 0; y < project.map.heightTiles; y++) for (let x = 0; x < project.map.widthTiles; x++) {
      const p = tileScreenPosition(x, y, originX, originY)
      context.beginPath(); context.moveTo(p.x + 32, p.y); context.lineTo(p.x + 64, p.y + 16); context.lineTo(p.x + 32, p.y + 32); context.lineTo(p.x, p.y + 16); context.closePath(); context.stroke()
    }
  }
  for (const layer of [2, 3]) {
    if (!layers.includes(layer)) continue
    const sorted = project.placements.filter((item) => item.layer === layer).sort((a, b) => (a.x + a.y) - (b.x + b.y))
    for (const placement of sorted) {
      const asset = assets.get(placement.assetId)
      const image = imageFor(asset)
      if (!asset || !image) continue
      const size = displaySize(asset)
      const { x, y } = tileScreenPosition(placement.x, placement.y, originX, originY)
      const anchor = spriteAnchor(placement, asset, originX, originY)
      const drawX = anchor.x - size.width / 2
      const drawY = anchor.y - size.height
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
