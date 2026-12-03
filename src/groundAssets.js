import grassUrl from '../../Test Assets/grass-tile.svg?url'
import roadUrl from '../../Test Assets/road-tile.svg?url'
import sidewalkUrl from '../../Test Assets/sidewalk-tile.svg?url'
import intersectionUrl from '../../Test Assets/intersection.svg?url'
import flowerPatchUrl from '../../Test Assets/flower bed.svg?url'

export const TILE_PX = 64
export const INTERSECTION_PX = TILE_PX * 2
export const GROUND_URLS = { grass: grassUrl, road: roadUrl, sidewalk: sidewalkUrl, intersection: intersectionUrl, flowerPatch: flowerPatchUrl }

export function loadGroundAssets() {
  return Promise.all(Object.entries(GROUND_URLS).map(([key, src]) => new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve([key, image])
    image.onerror = () => resolve([key, null])
    image.src = src
  }))).then(Object.fromEntries)
}
