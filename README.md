# Brick Town

Brick Town is a browser-based, image-first town editor. The map is assembled from SVG and PNG assets on a 64 × 64 px source grid, then shown in a 2D isometric view.

## Start the app

```sh
npm install
npm run dev
```

Open `/build` to edit the town or `/town` to visit it. The editor and visitor view use the same saved map.

## Use the editor

1. Choose **All layers** or **Layer 1**, **Layer 2**, or **Layer 3** to control what is visible. Higher numbered layers draw above lower layers.
2. Choose an asset in the library. The picture is previewed over the map; click a free tile to place it. The active layer is shown in **Place on**.
3. On Layer 1, choose a ground tile such as a road or sidewalk, then click a base tile to replace it. Larger ground pictures replace their full footprint; uncovered cells return to grass. Layer 1 artwork keeps its fixed pixel size.
4. On Layers 2 and 3, asset pixel size determines the grid footprint. A 64 × 64 image occupies one tile; a 128 × 128 image occupies a 2 × 2 footprint. Assets cannot overlap another asset on the same layer.
5. Select a placed asset by clicking it, then drag it to move by whole tiles. A red preview means the spot is blocked. Drag empty map space to pan; hold Space and drag, or use the middle mouse button, to pan anywhere. Use the inspector arrows for exact one-tile moves, pixel nudges, or delete. Baseplate pictures stay locked.
6. Use **Add SVG or PNG** to inspect source pixels and tile size before adding a picture. Imported files are preserved as image data and can be removed from the library.
7. Use **+ Column** or **+ Row** to grow the map. **− Column** and **− Row** reduce it. Reducing is blocked if it would cut off a building or decoration; move or remove the item first. New cells and cells revealed under a cut intersection are filled with grass.
8. Use **−**, **+**, **Fit**, or the mouse wheel over the map to zoom.
9. Changes save automatically in this browser. Click **Save town** to save immediately. Use **Undo/Redo** or Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z to step through edits; Delete/Backspace removes the selected placement and Escape cancels placement or selection.
10. Download a backup to keep a portable copy, including imported artwork. Restore backup replaces this browser’s current town after validation and confirmation. Saved towns and history do not sync to other browsers or devices.

The baseplate uses 64 × 64 px tiles. Intersections are 128 × 128 px (2 × 2 tiles). The starter town preserves the existing 26 × 26 map and building locations. Characters are static image sprites.

## Where things live

- `src/features/editor` — editor screen, controls, and styles
- `src/features/town` — visitor canvas, starter map, and town project data
- `src/features/assets` — built-in asset catalogue and SVG/PNG import inspection
- `src/engine/grid` — tile footprints, occupancy, layer, and expansion rules
- `src/engine/renderer` — the isometric image projection and canvas drawing
- `src/services/mockBackend` — project payload, browser persistence, and mock API request shape
- `public/assets` — editable baseplate, building, character, and decoration SVG files

The only backend endpoint is a mock request descriptor (`PUT /api/town/project`). Since the app has no server yet, the complete versioned payload is stored in IndexedDB, with localStorage as a browser fallback. Imported image data is included in that payload.

## Verify

```sh
npm test
npm run build
```
