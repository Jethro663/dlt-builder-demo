# Layer 1 Art and Pinch Zoom Design

## Goal

Refresh Brick Town's Layer 1 surfaces and improve touch navigation for iPad users while preserving the existing map format and editor workflows.

## Current State

- Layer 1 has four built-in SVG assets: grass, road, sidewalk, and a 2×2 intersection.
- Ground art is drawn through the existing isometric canvas renderer. Terrain transitions are based on neighboring Layer 1 cells.
- `TownCanvas` uses Pointer Events for taps, object movement, and one-pointer panning. Wheel, zoom buttons, and `touch-action: none` are already supported.

## Design

Keep the existing bright vector style and the 64×64 tile geometry; retain the intersection's 128×128 footprint. Redraw the four ground materials with restrained texture and no per-cell outer strokes. Use cool slate asphalt, warm low-contrast sidewalk paving, and clearer but continuous intersection markings. Keep fine details subtle at normal map scale.

Provide three seamless grass patterns in total: the current grass style refined as the base plus two compatible variants. The renderer chooses variants automatically and deterministically by map cell, avoiding identical variants in orthogonally adjacent grass cells. All variants retain the `grass` terrain type and remain an internal rendering detail rather than separate selectable assets. Existing saved project data requires no migration.

Add two-pointer pinch handling to `TownCanvas`. Scale between the current 50% and 250% zoom limits while keeping the map point beneath the fingers' midpoint anchored. A pinch must not select, move, or place map items when the gesture ends. Existing tap, one-pointer pan, wheel, and button zoom behavior remains available. Pointer gesture handling stays on the canvas, so browser behavior outside the map is unaffected.

## Acceptance

- Grass variants tile seamlessly, stay stable across redraws and camera movement, and do not repeat on adjacent grass cells.
- Road, sidewalk, and intersection art reads as a cohesive set at normal zoom, without outlines around every tile; terrain changes remain legible.
- Existing saved towns load without a schema change, and Layer 1 placements remain editable as before.
- On an iPad-sized touch surface, pinch zoom follows the finger midpoint, respects zoom limits, and does not accidentally trigger a map tap or placement. Single-finger interactions and desktop zoom controls still work.
- The production build succeeds and visual review covers the starter town and editor.

## Constraints

- Do not add dependencies or change the project data schema.
- Keep the grass verge and terrain transition behavior already present.
- Do not add automated tests unless requested; use build and visual verification for this task.
