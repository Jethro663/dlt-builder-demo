export function createRenderScheduler(draw, requestFrame, cancelFrame) {
  let frameId = null
  let disposed = false

  return {
    request() {
      if (disposed || frameId !== null) return
      frameId = requestFrame(() => {
        frameId = null
        if (!disposed) draw()
      })
    },
    cancel() {
      disposed = true
      if (frameId !== null) cancelFrame(frameId)
      frameId = null
    },
  }
}

export function canvasPixelRatio(devicePixelRatio, interacting) {
  const ratio = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1
  return Math.min(ratio, interacting ? 1 : 2)
}

export function visibleWorldRect(width, height, zoom, pan, translateY = 0) {
  const safeZoom = Math.max(0.0001, zoom)
  const left = -pan.x / safeZoom
  const top = -pan.y / safeZoom - translateY
  return {
    left,
    top,
    right: width / safeZoom - pan.x / safeZoom,
    bottom: height / safeZoom - pan.y / safeZoom - translateY,
  }
}

export function visibleTileRange(rect, originX, originY, mapWidth, mapHeight, margin = 2) {
  const coordinates = [
    [rect.left, rect.top],
    [rect.right, rect.top],
    [rect.left, rect.bottom],
    [rect.right, rect.bottom],
  ].map(([x, y]) => {
    const u = (x - originX) / 32
    const v = (y - originY) / 16
    return { x: (u + v) / 2 - 1, y: (v - u) / 2 }
  })
  return {
    minX: Math.max(0, Math.floor(Math.min(...coordinates.map(({ x }) => x)) - margin)),
    minY: Math.max(0, Math.floor(Math.min(...coordinates.map(({ y }) => y)) - margin)),
    maxX: Math.min(mapWidth - 1, Math.ceil(Math.max(...coordinates.map(({ x }) => x)) + margin)),
    maxY: Math.min(mapHeight - 1, Math.ceil(Math.max(...coordinates.map(({ y }) => y)) + margin)),
  }
}

export function intersectsRect(rect, viewport) {
  return rect.right >= viewport.left && rect.left <= viewport.right && rect.bottom >= viewport.top && rect.top <= viewport.bottom
}

export function forEachVergeCell(width, height, visit) {
  for (let x = -1; x <= width; x++) {
    visit(x, -1)
    visit(x, height)
  }
  for (let y = 0; y < height; y++) {
    visit(-1, y)
    visit(width, y)
  }
}
