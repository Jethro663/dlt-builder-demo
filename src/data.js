export const S = 56 // tile size (px)
export const U = 16 // baseplate thickness (px) — block height is measured in these units
export const MAX_H = 8
export const MIN_H = 0.5

export const PRESETS = [
  { type: 'brick', label: 'Brick', icon: '🧱', color: '#e63946', h: 3.5 },
  { type: 'cottage', label: 'Cottage', icon: '🏠', color: '#f4a261', h: 3.5 },
  { type: 'shop', label: 'Shop', icon: '🏪', color: '#2a9df4', h: 4.5 },
  { type: 'tower', label: 'Tower', icon: '🏰', color: '#9d8df1', h: 7 },
  { type: 'road', label: 'Road', icon: '🛣️', color: '#4a5159', h: 0.5 },
  { type: 'pond', label: 'Pond', icon: '💧', color: '#4cc9f0', h: 0.5 },
]

export const COLORS = ['#e63946', '#f4a261', '#ffd166', '#2a9df4', '#9d8df1', '#f8f9fa', '#4a5159', '#ff70a6']
