import { BUILTIN_ASSETS } from '../../features/assets/library.js'

const DB_NAME = 'brick-town-editor'
const STORE_NAME = 'projects'
const PROJECT_KEY = 'town'
const FALLBACK_KEY = 'brick-town:town-payload'

function openDb() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error('IndexedDB is unavailable'))
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function saveTownPayload(payload) {
  const saved = { ...payload, updatedAt: new Date().toISOString() }
  try {
    const db = await openDb()
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put(saved, PROJECT_KEY)
      tx.oncomplete = resolve
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  } catch {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(saved))
  }
  return saved
}

export async function loadTownPayload() {
  try {
    const db = await openDb()
    const result = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const request = tx.objectStore(STORE_NAME).get(PROJECT_KEY)
      request.onsuccess = () => resolve(request.result ?? null)
      request.onerror = () => reject(request.error)
    })
    db.close()
    if (result) return migrateTownPayload(result)
  } catch {
    // The localStorage fallback keeps mock saves available in restricted browsers.
  }
  try {
    const saved = JSON.parse(localStorage.getItem(FALLBACK_KEY))
    return saved ? migrateTownPayload(saved) : null
  } catch { return null }
}

export function migrateTownPayload(payload) {
  const builtins = new Map(BUILTIN_ASSETS.map((asset) => [asset.id, asset]))
  return {
    ...payload,
    schemaVersion: 2,
    assets: (payload.assets || []).map((asset) => {
      const current = builtins.get(asset.id)
      return current ? { ...asset, src: current.src, widthPx: current.widthPx, heightPx: current.heightPx, terrainType: current.terrainType, locked: current.locked } : asset
    }),
  }
}

export function createSaveRequest(payload) {
  return { method: 'PUT', url: '/api/town/project', body: payload }
}

export async function mockPutTownProject(payload) {
  const request = createSaveRequest(payload)
  const saved = await saveTownPayload(request.body)
  return { status: 200, request, project: saved }
}

