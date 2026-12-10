export const BUILTIN_ASSETS = [
  { id: 'grass', name: 'Grass tile', src: '/assets/baseplate/grass-tile.svg', widthPx: 64, heightPx: 64, category: 'tiles', preferredLayer: 1, renderMode: 'ground', terrainType: 'grass', locked: true },
  { id: 'road', name: 'Road tile', src: '/assets/baseplate/road-tile.svg', widthPx: 64, heightPx: 64, category: 'roads', preferredLayer: 1, renderMode: 'ground', terrainType: 'road', locked: true },
  { id: 'sidewalk', name: 'Sidewalk tile', src: '/assets/baseplate/sidewalk-tile.svg', widthPx: 64, heightPx: 64, category: 'tiles', preferredLayer: 1, renderMode: 'ground', terrainType: 'sidewalk', locked: true },
  { id: 'intersection', name: 'Intersection', src: '/assets/baseplate/intersection.svg', widthPx: 128, heightPx: 128, category: 'roads', preferredLayer: 1, renderMode: 'ground', terrainType: 'road', locked: true },
  { id: 'flower-bed', name: 'Flower bed', src: '/assets/decoration/flower-bed.svg', widthPx: 64, heightPx: 64, category: 'decoration', preferredLayer: 2, renderMode: 'sprite', locked: false },
]

// Internal render variants; these are intentionally not town assets or editor choices.
export const GRASS_VARIANT_SOURCES = [
  '/assets/baseplate/grass-tile.svg',
  '/assets/baseplate/grass-tile-variant-2.svg',
  '/assets/baseplate/grass-tile-variant-3.svg',
]

export const BUILDING_ASSETS = ['textbook', 'sem', 'genyo', 'checkbox', 'training', 'mind', 'sales'].map((id) => ({
  id, name: id, src: `/assets/buildings/${id}.svg`, widthPx: 192, heightPx: 224, category: 'buildings', preferredLayer: 2, renderMode: 'sprite', locked: false,
}))

export const CHARACTER_ASSETS = [
  { id: 'mica', name: 'Mica Reyes' },
  { id: 'santos', name: 'Prof. Santos' },
  { id: 'tala', name: 'Tala Cruz' },
  { id: 'migs', name: 'Migs Lim' },
  { id: 'bea', name: 'Bea Tan' },
  { id: 'dante', name: 'Dante Ong' },
  { id: 'joy', name: 'Joy Villar' },
  { id: 'rey', name: 'Rey Cabral' },
].map(({ id, name }) => ({ id, name, src: `/assets/characters/${id}.svg`, widthPx: 64, heightPx: 96, category: 'characters', preferredLayer: 3, renderMode: 'sprite', locked: false }))

export const TOWN_ASSETS = [...BUILTIN_ASSETS, ...BUILDING_ASSETS, ...CHARACTER_ASSETS]
