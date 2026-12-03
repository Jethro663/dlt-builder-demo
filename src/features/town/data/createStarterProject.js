import { TILE_SIZE_PX } from '../../../engine/grid/model.js'

const MAP_SIZE = 26
const ROAD_LINES = [4, 11, 18]
const INTERSECTIONS = [5, 12, 19]

export function createStarterProject({ assets, buildings = [], npcs = [] }) {
  const placements = []
  const get = (id) => assets.find((asset) => asset.id === id)
  const baseplateAssetIds = new Set(['grass', 'road', 'sidewalk', 'intersection'])
  const covered = new Set()
  for (const x of INTERSECTIONS) {
    for (const y of INTERSECTIONS) {
      for (let dy = -1; dy <= 0; dy++) for (let dx = -1; dx <= 0; dx++) covered.add(`${x + dx},${y + dy}`)
      placements.push({ id: `intersection-${x}-${y}`, assetId: 'intersection', layer: 1, x: x - 1, y: y - 1, offsetX: 0, offsetY: 0, locked: true })
    }
  }
  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      if (covered.has(`${x},${y}`)) continue
      const road = ROAD_LINES.some((line) => x === line || x === line + 1 || y === line || y === line + 1)
      const sidewalk = !road && ROAD_LINES.some((line) => x === line - 1 || x === line + 2 || y === line - 1 || y === line + 2)
      const assetId = road ? 'road' : sidewalk ? 'sidewalk' : 'grass'
      placements.push({ id: `${assetId}-${x}-${y}`, assetId, layer: 1, x, y, offsetX: 0, offsetY: 0, locked: true })
    }
  }
  const buildingPlacements = buildings.map((building, index) => ({
    id: `building-${building.id}`,
    assetId: building.id,
    layer: 2,
    x: building.x,
    y: building.y,
    offsetX: 0,
    offsetY: 0,
    label: building.name,
    metadata: { sourceType: 'building', salesOnly: !!building.salesOnly, tag: building.tag, does: building.does, crumbs: building.crumbs, icon: building.icon, wall: building.wall, roof: building.roof },
    locked: false,
  }))
  const npcPlacements = npcs.map((npc, index) => ({
    id: `npc-${npc.id}-${index}`,
    assetId: npc.id,
    layer: 3,
    x: 2 + ((index * 7 + 3) % 21),
    y: 2 + ((index * 11 + 5) % 21),
    offsetX: 0,
    offsetY: 0,
    label: npc.name,
    metadata: { sourceType: 'npc', role: npc.role, friends: npc.friends ?? [] },
    locked: false,
  }))
  return {
    schemaVersion: 2,
    map: { widthTiles: MAP_SIZE, heightTiles: MAP_SIZE, tileSizePx: TILE_SIZE_PX },
    assets: assets.map((asset) => ({ ...asset, locked: baseplateAssetIds.has(asset.id) })),
    placements: [...placements, ...buildingPlacements, ...npcPlacements],
    updatedAt: null,
  }
}
