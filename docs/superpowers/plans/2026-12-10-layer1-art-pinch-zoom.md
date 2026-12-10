# Layer 1 Art and Pinch Zoom Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Refresh all built-in Layer 1 ground art, add stable automatic grass variation, and support midpoint-anchored pinch zoom on touch devices.

**Architecture:** Keep the existing SVG assets and canvas renderer. Add two internal grass SVG variants and choose among three seamless patterns by map coordinate, avoiding identical orthogonal neighbors. Extend the existing `TownCanvas` pointer handlers with a separate two-touch pinch state while retaining its current single-pointer behavior.

**Tech Stack:** React 18, Vite 5, SVG, Canvas 2D, Pointer Events.

## Global Constraints

- Do not add dependencies or change the project data schema.
- Keep the grass verge and terrain transition behavior already present.
- Do not add automated tests unless requested; use build and visual verification for this task.

---

### Task 1: Refresh Layer 1 Ground Art

**Files:**
- Modify: `src/features/assets/library.js`
- Modify: `src/engine/renderer/drawTown.js`
- Modify: `public/assets/baseplate/grass-tile.svg`, `road-tile.svg`, `sidewalk-tile.svg`, `intersection.svg`
- Create: `public/assets/baseplate/grass-tile-variant-2.svg`, `grass-tile-variant-3.svg`

**Interfaces:**
- `GRASS_VARIANT_SOURCES` is an internal three-entry list of 64×64 SVG URLs, base grass first; keep it out of `TOWN_ASSETS` so variants are not selectable in the editor.
- The renderer treats every grass variant as terrain type `grass`; existing Layer 1 placements and saved project payloads remain unchanged.

- [ ] Refine the grass, road, sidewalk, and 128×128 intersection SVGs in the approved bright vector style. Use subtle texture, continuous surface markings, and no per-cell outer borders.
- [ ] Add two compatible grass SVGs with the same 64×64 geometry and seamless edges.
- [ ] Export `GRASS_VARIANT_SOURCES` from `library.js` without adding variants to `BUILTIN_ASSETS` or `TOWN_ASSETS`.
- [ ] Build a row-major map of Layer 1 ground terrain and assign each grass cell a coordinate-seeded variant. If the chosen variant matches the already assigned left or upper grass neighbor, advance to the next variant modulo three.
- [ ] Draw each 1×1 grass placement with its assigned SVG. Keep the grass verge on the base grass SVG and keep all three variants in the same terrain group for transitions.

### Task 2: Add Two-Pointer Pinch Zoom

**Files:**
- Modify: `src/features/town/TownCanvas.jsx`

**Interfaces:**
- Keep the public `TownCanvas` props unchanged; use its existing `zoomFactor`, `onZoomChange`, and pan state.
- Store active touch pointers and the pinch start state in refs; do not persist gesture state to the project.

- [ ] Track active touch pointer positions separately from the existing single-pointer drag state.
- [ ] When two touch pointers are active, cancel any pending single-pointer drag preview and capture both pointers as a pinch gesture.
- [ ] Scale by the current distance divided by the starting distance, clamped to `0.5`–`2.5`; update pan so the world point under the starting midpoint stays under the current midpoint.
- [ ] Suppress the click generated at the end of a pinch so it cannot select, move, or place an item. If one finger remains after the pinch, end the gesture and require a fresh pointer-down before panning.
- [ ] Keep taps, single-pointer pan and object movement, wheel zoom, zoom buttons, and the existing canvas `touch-action: none` behavior intact.

### Task 3: Build and Visually Review

**Files:**
- Review: starter town and editor in the local browser.

- [ ] Run `npm run build`; expect a successful Vite production build.
- [ ] Review the town at fit and closer zoom: grass patterns vary without matching side-by-side, terrain transitions remain clear, and the verge still blends into grass.
- [ ] Review road, sidewalk, and intersection details at normal scale; confirm no per-cell outlines return.
- [ ] Review the editor's Layer 1 view and confirm grass variants do not appear as separate selectable assets.
- [ ] On a touch-capable browser, pinch in and out around the finger midpoint; confirm zoom bounds and no accidental click/place. Confirm a single touch still pans and taps work.
- [ ] Run `git diff --check`; expect no whitespace errors.
