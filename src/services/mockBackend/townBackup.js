import { getPlacementError, TILE_SIZE_PX } from '../../engine/grid/model.js'
import { migrateTownPayload } from './projectStore.js'

const BACKUP_FORMAT = 'brick-town-backup'
const BACKUP_VERSION = 1

export function serializeTownBackup(project) {
  return JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION, project }, null, 2)
}

function fail(reason) {
  throw new Error(`This backup ${reason}.`)
}

function isSafeAssetSource(src) {
  if (/^\/assets\/[A-Za-z0-9._/-]+$/.test(src) && !src.includes('..')) return true
  return /^data:image\/(?:svg\+xml|png)(?:;[^,]*)?,/i.test(src)
}

export function parseTownBackup(text) {
  let backup
  try { backup = JSON.parse(text) } catch { fail('is not valid JSON') }
  if (backup?.format !== BACKUP_FORMAT || backup.version !== BACKUP_VERSION || !backup.project) fail('is not a Brick Town backup')

  const project = backup.project
  if (!Number.isInteger(project.map?.widthTiles) || project.map.widthTiles < 1 || !Number.isInteger(project.map?.heightTiles) || project.map.heightTiles < 1 || project.map.tileSizePx !== TILE_SIZE_PX) fail('has invalid map dimensions')
  if (!Array.isArray(project.assets) || !Array.isArray(project.placements)) fail('is missing its asset or placement list')

  const assetIds = new Set()
  for (const asset of project.assets) {
    if (!asset || typeof asset.id !== 'string' || !asset.id || assetIds.has(asset.id)) fail('has an invalid or duplicate asset')
    assetIds.add(asset.id)
    if (!Number.isFinite(asset.widthPx) || asset.widthPx <= 0 || !Number.isFinite(asset.heightPx) || asset.heightPx <= 0 || typeof asset.src !== 'string' || !isSafeAssetSource(asset.src)) fail('contains an invalid asset image')
    if (asset.scale != null && (!Number.isFinite(asset.scale) || asset.scale <= 0)) fail('contains an invalid asset scale')
  }

  const placementIds = new Set()
  const accepted = []
  for (const placement of project.placements) {
    if (!placement || typeof placement.id !== 'string' || !placement.id || placementIds.has(placement.id) || !assetIds.has(placement.assetId)) fail('has an invalid or duplicate placement')
    placementIds.add(placement.id)
    if (![1, 2, 3].includes(placement.layer) || !Number.isInteger(placement.x) || !Number.isInteger(placement.y) || !Number.isInteger(placement.offsetX ?? 0) || !Number.isInteger(placement.offsetY ?? 0)) fail('has an invalid placement position')
    const error = getPlacementError({ ...project, placements: accepted }, placement)
    if (error) fail(`contains an invalid placement (${error})`)
    accepted.push(placement)
  }
  return migrateTownPayload(project)
}
