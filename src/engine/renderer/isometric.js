export const HALF_TILE = 32

export function viewportToWorld(clientX, clientY, rect, zoom, pan = { x: 0, y: 0 }) {
  return { x: (clientX - rect.left - pan.x) / zoom, y: (clientY - rect.top - pan.y) / zoom }
}

export function panFromPointerDelta(startPan, startPointer, pointer) {
  return { x: startPan.x + pointer.x - startPointer.x, y: startPan.y + pointer.y - startPointer.y }
}

export function tileScreenPosition(x, y, originX, originY) {
  return { x: originX + (x - y) * HALF_TILE, y: originY + (x + y) * HALF_TILE / 2 }
}

export function screenToTile(screenX, screenY, originX, originY) {
  const u = (screenX - originX) / HALF_TILE
  const v = (screenY - originY) / (HALF_TILE / 2)
  // The image-space diamond center maps to lattice coordinate (x + 1, y).
  // Round to the nearest diamond center so pointer clicks select visible tiles.
  return { x: Math.round((u + v) / 2 - 1), y: Math.round((v - u) / 2) }
}

export function drawGroundTile(context, image, screenX, screenY, width = 64, height = 64) {
  context.save()
  context.transform(0.5, 0.25, -0.5, 0.25, screenX + 32, screenY)
  // Bleed opaque ground art slightly past cell edges to cover canvas antialias gaps.
  const bleed = Math.min(0.75, width / 32, height / 32)
  context.drawImage(image, -bleed, -bleed, width + bleed * 2, height + bleed * 2)
  context.restore()
}
