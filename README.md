# Claytopia Adventure — Web edition v1.9.0

React, TypeScript, Vite and Three.js. This is the browser game intended for Google AI Studio preview and normal WebGL2 desktop/mobile browsers. The separate Unity source under UnityClaytopia is preserved and is not needed for web preview.

## Run
```sh
npm ci
npm run dev
```
Vite serves on port 3000 and listens on 0.0.0.0. In AI Studio re-import the latest main branch (or upload the repository ZIP), allow dependencies to install, and start Preview. No Unity editor, API key, database, external model server, or backend is necessary to play.

```sh
npm run lint
npm run build
npm run test:campaign
npm run test:art
npm run test:models
npm run test:finish
npm run test:environment
npm run test:biomes
npm run test:exploration
```
The campaign data test uses Node 22+ with TypeScript strip-types support. AI Studio must support WebGL2 in its preview frame. If needed, append `?compat=1` for low graphics.

## Features
- Exploration 1.9: all 100 campaign stages have an optional walkable side expedition, with four route silhouettes, twelve biome-themed cave entrances, a local guide, destructible gate, breakable pots/crates and one of three secret mission types. Walk behind the starting island, approach the guide, then press R (or tap the contextual button). Break the sealed entrance using R or attacks, complete the keepsake, lantern or supply mission, then return to the guide for 12–20 explorer coins and 25 XP. Secret completion is saved per level and cannot be rewarded again on restart. Main gates and checkpoints are unaffected; timed side challenges hide optional expeditions, and story/free race clocks pause while on the branch. This is a level-based semi-open-world expansion, not a single continuous world map.
- Coin variety 1.9: the fixed center-and-two-side formation has been removed from generated levels 5–100. Each level uses stable seeded placement with different patterns, counts, orientation, floor shape, wall clearance, relays and optional empty starts. Main coin gate totals are computed from the generated coins, and classic levels 1–4 keep their original hand-authored coin collections.
- Studio art 1.8: 12 new original Blender GLB packs, each with a different boss, local enemy and alternate landmark (36 new sculpts, 4.3 MB total). Forest mushroom monarch, lava golem, candy confectioner, crystal beetle, sky griffin, castle knight, ice mammoth, desert sphinx, ocean kraken, haunted wraith, prehistoric dinosaur and space robot. Each creature has separate animated limb, eye and brow pivots; the existing hero uses a separate skeletal animation rig. All packs use the smooth clay finish and local asset fallback. The Blender modelling source is in `art/build_biome_models.py` (run `blender -b -t 2 --python art/build_biome_models.py`).
- Combat 1.8: generated guards telegraph attacks, lock their aim, then expose a recovery opening; heavy strikes and skill can interrupt a windup, and shield guards become vulnerable during recovery. Survival waves mix the three roles. Boss projectile patterns vary in spread/count for crystal, ocean and space. Existing campaign routes, missions and saves remain intact.
- Environment 1.7: twelve independently styled terrain, skyline, palette and scenery kits. Normal generated surfaces have custom rounded terrain meshes, visible earth/rock layers, castle masonry, desert terraces, jungle vines and themed low-profile pathways; crumble/spring and moving-platform visuals/colliders remain unchanged. Unique set pieces include castle courtyards, fountain and markets; forest trees and cottages; icy pines, snow peaks and cabins; volcano and furnace; candy shops; crystal clusters; windmills; temples and oasis; coral and shells; lanterns and crooked trees; jungle foliage and fossil nests; space habitat and satellite dishes. Animated decorative inhabitants, pennants, rotors and selected elevated waterfalls/lava cascades. Theme-specific gradient sky, atmospheric colors, lighting and water. Original GLB assets remain integrated. First four original stages receive new decor and backgrounds without changing their base collision geometry. All campaign routes, progress and combat remain unchanged.
- 1.6.1 surface hotfix: removes periodic ridge-based shader normal distortion and repetitive fingerprint ring bump textures. Smooth model-space irregular pigmentation preserves the Blender silhouettes and normal shading.
- Studio art 1.6: 13 original Blender-exported binary glTF models bundled in `public/models` (16-bone Pip hero and 12 world landmark models). Six exported animation clips (Idle, Run, Jump, Block, Attack, Dodge), mixer crossfades, palm bone weapon attachment, skin/coat customization, separate manually composed landmark vistas for each biome, local clay surface shading and existing cinematic effects. No AI API or external model host. Compatibility mode retains the lightweight 1.5 model path; files that fail loading fall back individually. The original Python modelling source is in `art/build_models.py`; run `blender -b -t 2 --python art/build_models.py` using Blender 4.3+.
- Cinematic 1.5 upgrade: original fused clay meshes with organic surface irregularities, sculpted hero faces and articulated hands/boots, tapered boss trunks and tentacles, remodeled mushroom houses and trees, and coral details. Blended gait, jump/landing squash and stretch, dodge, block and attack poses, eye blinks, brows and scarf motion. Bosses visibly wind up, attack, stagger and collapse. Cancelable level and boss camera reveals, sprint FOV, subtle film grading and FXAA; High adds screen-space ambient occlusion and distance softening. Low/compatibility bypasses the post pipeline. These are procedural runtime models, not imported artist-authored assets.
- All 100 level names and progression remain; the first four handcrafted levels are preserved and levels 5–100 use redesigned routes and objectives. Use Choose level (free play) to inspect any of them. Level names, story, completion, next level, total progress and persistence use the full campaign size.
- 12 biome-specific sculpted art sets: mushroom woodland, volcanic forge, sugar village, crystal cavern, cloud kingdom, royal citadel, frozen village, sun temple, coral sanctuary, lantern graveyard, amber jungle and Starfall colony. Each has its own landmark structures, decorative geometry, sky scenery, lighting, costume accessories and terrain details. Pip automatically changes headgear and backpack by biome; unlocked heroes retain their own head silhouettes with biome accessories. 25 boss encounters including the original Mushroom King and Frost Guardian; generated bosses have biome-specific anatomy and named variations, not a common recolored body. Boss action telegraphs remain readable and attack sequence varies by biome. Generated stages are loaded on demand and prior generated-stage resources are released to bound browser memory. Ten authored layout archetypes are rotated and mirrored across the chapters; these are not 100 uniquely handcrafted maps.
- New gameplay: branching relic expeditions, vertical double-jump ascents, visibly crumbling tiles that respawn, launch pads, walled runestone mazes, directional rafts, guard strongholds with scouts, shield guards and ranged casters, timed obstacle dashes and guardian citadels. Ice has lower traction; space has lower gravity. Gates follow the stage mission instead of always requiring every coin. Try levels 5, 7, 9, 11, 14, 17, 19 and 23 from Choose level.
- Six selectable heroes with silhouette variations and gameplay bonuses, four optional companions with passive effects, outfits, weapons, power-ups. Unlock heroes and pets with earned explorer coins. Five weapons are represented; premium weapon/outfit packs remain gated by real native entitlements (not a fake web purchase).
- Story/free play; Time Trial (100 seconds), Treasure Hunt (three emeralds plus normal gate objective), Boss Rush (ten selected bosses), Survival (waves on a separate arena), Endless (chain stages and record streak).
- Local explorer coins, XP ranks, daily login and daily mission rewards, challenge records, previous campaign/wardrobe saves. Offline data is client-side and not suited for real-valued purchases.
- Desktop: R interact with nearby guide or object, WASD/arrow movement, Space double jump, Shift sprint, F attack, G heavy strike, E skill (six-second cooldown), Q dodge, Ctrl block, right/left drag orbit, wheel zoom, V view toggle, Esc pause. Mobile joystick and touch action buttons.

## Monetization & online
Native Android bridge callbacks remain available, but actual web billing/AdMob and multiplayer/cloud saves are not integrated. The web shop cannot grant fake purchases or paid entitlements. Review production privacy, consent and signed Android builds separately.

## Validation
TypeScript and Vite production build, deterministic campaign-data sanity checks. See browser test notes in docs. Complete playthroughs of all 100 levels, physical phone performance, Google AI Studio's own live preview and Play Store release remain separate acceptance tests. Art combines original Blender-generated GLB sculptures, runtime terrain meshes and clay shaders; it is not offline studio CGI or a pixel-exact reproduction of reference images. Biomes and their boss families are reused across stages with named variations; full playthrough and physical-device performance tests remain outstanding.

## License
Three.js is licensed under the MIT License (see LICENSE).
