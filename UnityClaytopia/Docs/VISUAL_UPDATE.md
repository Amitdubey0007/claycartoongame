# Art pass 0.2 — miniature clay diorama

Addresses the first real editor screenshot: neon flat grass, generic humanoid boss, sparse trees and foliage blocking the camera. This update is a focused visual source revision on the existing Unity branch; progression and controls remain compatible.

- Shared original hand-rolled lump meshes and beveled slab geometry, 256px pigment / fingerprint normal textures, warmer palette and directional light plus cool bounce.
- Detailed explorer (hat, ears, brow, eye glints, scarf, backpack, straps, boot soles), and a distinct large stone guardian with strong shoulders, gauntlets, crown growth and chest jewel. Guardian theme changes with story world; it is not yet ten separate authored boss models.
- Layered terracotta islands, pebbled trails, wildflowers, mushrooms, hand-built trees, arena ring pavers and ancient pillars; more distant diorama scenery.
- Ground stays collidable; scenery is non-blocking for players. New camera-only foliage colliders and a wider, higher initial camera. Enemy combat and pickups are not combined into static decoration batches.
- Smaller boss and status HUD panels at the top; attack alerts at the bottom. Decoration meshes combined by material to reduce renderers; measure actual device performance.

No original music or sound is added. This is still a procedural visual prototype, not a cinematic asset pack. The Unity editor is unavailable to the authoring environment: compilation, material rendering, camera and performance must be checked in the user's editor.

## Visual QA
1. Pull latest branch, reopen Unity (preserve the local project settings and saves), wait for script refresh.
2. Play Story Level 1; inspect character from front and back, trail, ground surface and foliage.
3. Play Boss Rush; confirm the guardian is stone-like, has a visible chest crystal and does not resemble the hero. Test camera orbit and collision near arena trees; check HUD doesn't cover the boss.
4. Test Low / Medium / High presets and measure FPS on target Android hardware. Check decoration meshes, shadow quality, mobile touch controls, moving-island collisions and all chapter palettes.
5. Use Game view 16:9 and Maximize On Play for inspection; actual screen scale is not the same as render quality.
