# Web release acceptance checklist — 3.5.0

The React/Three.js version is the preview target. Unity is not required.

## Sound and cinematic verification

- Run `npm run test:cinema` for audio asset presence, unique opening paths, clock scaling, camera-relative sound, cave sends, phase transitions and cancellation during async decoding. This test uses doubles for audio nodes and device speech.
- Run `npm run test:stability` for the real game loop, including retry, result framing, ending a shot with Back, a lethal boss strike, reduced motion, mixer persistence and reward idempotence.
- On a device with English voices enabled, open a guide conversation. Compare the guide and Pip. Tap Next quickly and then Skip. Check that previous lines stop and music comes back. Repeat with Dialogue voices at zero and verify subtitles still advance.
- Turn around a guardian with headphones on. Check direction, distance and phase changes. Walk inside a cave, jump and exit. Confirm echo tails fade. Open the pause menu or switch tabs to check for stray playback.
- On High with adaptive graphics off, rotate the camera in front of a distant landmark. Verify that near silhouettes remain readable and that hard camera cuts have no trails. Check Low and reduced motion separately.

## Hearthvale verification

- `npm run test:village` checks old saves, rejected actions, build costs, timed harvests, fishing, dragon stages, island height limits, per-kingdom rewards, trading and legendary unlocks.
- `npm run test:stability` runs `tests/village-runtime.mjs` against the loaded engine. It walks across the bridge with the joystick, checks the twelve cage sites, exercises interaction prompts, tests landing restrictions and runs two waves in Whisperwood. The test moves the player directly between individual sites and advances timers. It checks that stealth prevents pet attacks and that releasing a villager cannot pay twice.
- The Chromium smoke test also selects Village, opens the building plans and tracks a rescue by touch. See the browser instructions below.
- On a phone, check that each map label is easy to tap, that the fishing prompt stays visible in landscape and that the dragon can ascend, land, and depart each island. Check performance in a built village and during a two-wave invasion.
- Restart with an existing save. Verify that earned mounts, equipment and cave caches survive. Confirm the village persists after returning across the bridge, and reload from the mainland without spawning inside a cage.

## Hidden cave verification

- `npm run test:exploration` checks the generated campaign forks, six challenge types, retry rules for chimes and timed beacons, chest and guide payments, and save migration.
- `npm run test:overworld` checks that every regional entrance can be reached from the starting region on foot. All regional coins must be outside sealed rooms. `npm run test:adventure` also checks for overlapping shop and guide prompts.
- `npm run test:stability` checks the approach and guide height in each actual campaign stage. In Open World it verifies search, discovery, the two hits, eight camera angles, projected head and feet, the chest save and payment on returning to the guide.
- In a WebGL2 browser, walk through the cracked entrance, jump in the corners, rotate the camera, and leave by the same entrance. Check that the hero stays visible, the roof returns, and the minimap hides the exact pin until discovery.

## Phase 6C verification

- `npm run test:guide` checks persisted training steps, a save containing only completed levels, reward amounts, duplicate claims across reloads, full material storage, haptic fallback, timing boundaries, relative bearings and quest priorities.
- `npm run test:stability` constructs all 100 campaign stages and checks for a finite destination after each load. It exercises movement and double jump, a real attack during the last vulnerable window of a staged boss fight, the resulting gate and seal, duplicate claims, fixed difficulty in Survival, map pins, guide dialogue and the breakable cave entrance. This is an engine test with a simulated display.
- `npm run test:discovery` follows the active rune markers to solve all twelve vaults, including ordered, timed, hold and dial puzzles.
- The optional Chromium test uses a separate browser context with a synthetic level 2 save. It checks GLB requests, trophy migration and claims, a cutscene, a walking lesson, the audio request, reload and activation of the compact touch HUD. It uses normal startup for the campaign and compatibility mode for Open World. It checks layout at 390×844, 844×390, 360×740 and 740×360.

### Repeating the browser test

After `npm ci`, run `npm run build` and `npm run preview`. In a second terminal, install Playwright locally for testing and run against the preview server. Pass the local preview URL as the last argument if its port changed.

```sh
npm install --no-save --package-lock=false playwright@1.57.0
npx playwright install chromium
node tests/browser-smoke.mjs http://127.0.0.1:3000/
```

The optional test is separate from the Node suite. Browser emulation cannot establish phone FPS, thermal behaviour or vibration strength. Verify AI Studio and a physical phone separately. The automated campaign checks do not play every stage through to completion.

## Phase 6B verification

- `npm run test:feel` checks directional strikes, the timed guard window, reduced motion, pooled particle limits, adaptive and fixed frame budgets, quality changes, all four WAV segments, voice limits and mute behavior. The audio API and frame intervals are simulated.
- `npm run test:stability` loads each campaign stage and checks a two-enemy counterattack in Survival. The front guard takes one hit, the rear guard keeps its HP and a second block during cooldown does not prevent damage. It checks the persisted volume, mute and adaptive setting.
- For this release, eight pairs of expanded Three.js shaders compiled and linked on Mesa software OpenGL ES. The pairs covered clay and water with and without instancing, a skinned actor, sky, snow and color grading.

### Device checks still required

1. Test AI Studio with a cold cache. Verify the first interaction enables audio. Compare footfalls on snow, grass and shallow water. Set the effects volume, mute, reload and unmute.
2. On a Motorola Edge 40 in both orientations, hold the joystick while pressing Jump, Block, Hit and Dodge. Check both rows of action buttons, the level picker, map, inventory, boss HP and quest text for overlap. Open and close the wardrobe and rotate during play.
3. Compare sustained frame times and heat on the same route with Adaptive and Fixed. In Adaptive, two slow one-second intervals below 32 FPS reduce cost. Six consecutive intervals above 51 FPS restore one step. There is a three-second cooldown after a change. High enables depth effects. Low bypasses post-processing.
4. Confirm stable colors, shadows and trails in forest, ice, lava and a vault. Repeat the encounter with reduced motion enabled before launch. Check a heavy attack, a held block, a timed parry and a missed counter window.

## Phase 6A verification

Run `npm run lint`, `npm test` and `npm run build` from the repository root with Node 24. The suite runs every registered `test:*` script. The focused checks below also run independently.

| Check | Coverage |
| --- | --- |
| `npm run test:stability` | Real GLB parsing and game-loop steps for levels 1–100, Survival and Open World. Checks scenery at coins, pause and keyboard/touch input, camera drag cancellation, backgrounded loading, award limits, saved location, upgrade caps and graphics recovery events. |
| `npm run test:discovery` | Next required marker in sequence puzzles, Candy wrong first order, all regional missions and vault seals. |
| `npm run test:adventure` | 12 traders with solid roofs and an accessible interaction point, 36 gather sites and 108 event pickup locations. Checks route changes, visible mesh positions and map guidance. |

The runtime harness replaces the WebGL renderer and browser surfaces with test doubles. It advances two frames per campaign level and exercises selected gameplay actions. This checks construction and state changes. It does not measure rendering quality, FPS or full playthroughs.

### Manual release checks

- Test AI Studio on a fresh origin. Verify the model request count is 11 on normal startup and zero with `?compat=1`. Open an uncached region and then Open World. Verify up to 38 distinct GLBs and no errors in the browser console.
- On Motorola Edge 40, drag the camera and hold the joystick while opening a panel or switching apps. Return, release the controls and resume. Check for unintended movement, attack or camera changes.
- On dry ground away from enemies, pause and reload. Re-enter Open World and check the saved position. Repeat during flight and diving to verify a safe return. An explicit restart should use the regional spawn.
- Check a browser WebGL context loss and recovery, then a prolonged loss. Verify that the first recovers while paused and the latter performs one compatibility retry. Confirm there is no reload loop.
- Complete a campaign stage twice in one UTC day. Check equal objective progress on both runs and a single bank payout. Check that a fresh day permits pickup payouts while the first-clear bonus stays claimed.

## Earlier automated checks and historical browser runs

- `npm run lint`: TypeScript strict check.
- `npm run build`: Vite production output.
- `npm run test:campaign`: level count, unique names, 10 chapters, 25 boss encounters (including the two original special fights), generated route gap/elevation sanity, heroes/pets and daily reset.

The previous v1.2.0 headless Chromium smoke test of the production build in compatibility mode passed: startup with one WebGL canvas and no fatal error, level selector with exactly 100 options, story start, level 26 and level 100 loading, daily +20 coin claim, launch of Survival (wave 1), Boss Rush (guardian 1/10), Treasure Hunt (emerald counter), Time Trial (countdown) and Endless (streak counter), fox companion purchase/equip and persistence after reload. No page/console errors were captured. This uses software WebGL; default/high graphics performance and screenshot capture were not established.

For v1.3.0 a separate Chromium/WebGL compatibility-mode runtime harness checked relic collection/reset, actual collision removal/restoration on crumble tiles, spring launch velocity, maze collision and runestone activation, guard objective and heavy damage to shield guards, timed failure/retry, raft travel, and level 100 guardian gate readiness. Campaign checks cover all 96 redesigned stage definitions (ten route archetypes and six objective types). These are targeted engine checks, not complete human playthroughs.

For v1.4.0 a Chromium/WebGL harness loaded representative stages for all twelve biome families, verified one active biome costume and the animated boss limb structure on representative encounters, checked locked boss gates and re-ran the maze and crumble mechanics. It rendered eight actual scenes in compatibility mode and three with normal shadows; no page or shader errors were captured. The checks use software WebGL and do not establish frame rate on a physical phone.

These checks do not prove every level can be cleared. Manual browser/device acceptance:
- Open preview; verify the campaign menu says 100 levels and Choose level lists 1–100 grouped by chapter.
- Start a story, inspect 26, 40, 50, 60, 70, 80, 90, 100 by free play, play and complete each.
- Test keyboard/touch input, double jump, attack/heavy/skill/dodge/block, camera and checkpoint.
- Defeat all boss types and verify gate requirements and next-level transitions.
- Claim daily once; unlock a hero and pet with earned coins; reload and verify save.
- Time Trial expires; Treasure Hunt requires all three emeralds; Boss Rush advances after a guardian dies; Survival advances after all guards die; Endless records consecutive levels.
- Test Chrome desktop and Motorola Edge 40 browser, landscape touch game, memory and thermal performance after repeated level changes.
- Test AI Studio preview after importing the current main branch. Native ads/billing and online services remain unavailable in pure browser builds.

Existing saves use localStorage keys. An AI Studio preview in a different origin or iframe may use a separate storage area. The new explorer coin bank starts at zero; existing completed levels are not erased.

## v1.5 cinematic acceptance
- Node sculpt test verifies fused mesh topology, normals, valid indices and tapered tubes.
- Chromium software-WebGL runtime harness checked 13 representative boss-stage variants, hero knee articulation, jump stretch, block pose, boss windup, maze/crumble mechanics and rendered scenes at 5, 30, 50, 80 and 100 in compatibility and High-quality modes without page/shader errors. This is targeted scene/animation testing, not a full campaign playthrough.
- Select High graphics in the wardrobe for screen-space ambient occlusion and distance softening; Medium includes grading/FXAA, Low/compat bypasses post-processing. Camera reveals can be interrupted by movement or orbit input. Physical mobile frame rates and AI Studio's live iframe remain unverified.

## v1.6 Blender studio art acceptance
- `npm run test:models`: Three.js GLTFLoader parses all 13 bundled models; validates skin weights, 16-bone hierarchy, six animation clips, valid landmark bounds/mesh batches, observed animated palm and knee movement and weapon attachment. All assets are original, constructed in Blender with fusion/remesh, rounded surfaces and material batching.
- Offline Blender render of the exported Pip and woodland cottage visually inspected. It is an asset preview, not a browser gameplay screenshot. Production build and previous campaign/mesh checks pass. Browser and phone testing of this specific release are pending.
- Models load from local files before the engine starts, with per-asset fallback; compatibility mode bypasses them. `art/build_models.py` reconstructs the editable Blender objects and actions.

## v1.6.1 surface fix
- Screenshot reported raised repeating stripes on Blender foliage, cottages and Pip. Removed sinusoidal normal relief; legacy clay and sea use irregular pigment noise and softer bump depth rather than repeating rings. Shader source regression check, model parser and production build pass. Live AI Studio rendering still needs visual confirmation.

## v1.7 environment acceptance
- `npm run test:environment`: constructs all 12 scenery families, gradient sky textures, animation groups, shape variants, normal direction and visual terrain dimensions for campaign floors. Each visual-only terrain cap is staggered by a few millimeters to avoid coplanar overlap artifacts; collision dimensions stay unchanged.
- Offline Blender renders of representative forest and castle terrain/scenery were inspected during development. They are artwork reviews, not live AI Studio screenshots. Full browser GPU and phone performance/visual QA is pending.
- Each biome has distinct authored set-piece recipes, landscape silhouettes and ambient inhabitants. Artwork remains a mixture of existing Blender exports and newly authored real-time Three.js geometry. This is not a reconstruction of the reference images or 100 bespoke handcrafted maps. Decorative distant bridges/inhabitants and waterfalls are scenery, not new traversal mechanics or interactive NPCs.

## Art limitations
Handmade look comes from procedural meshes and material textures. Pip and 12 signature landmarks now use imported Blender GLBs. Skeleton animation uses explicitly keyed clay puppet poses with rigid per-part skin weights rather than a studio motion-capture workflow. Other characters retain their wardrobe silhouette accessories; boss bodies and much secondary scenery use the prior procedural art. The campaign is still built from authored route archetypes, not 100 individually sculpted maps. Film-quality reference parity and physical mobile performance are not established.


## v1.8 creature and combat release
- `npm run test:biomes`: parse twelve new GLBs and verify 36 distinct geometry signatures, grounded bounds, 144 named joint groups, independent instance poses, actual limb rotation, and enemy fit.
- All existing campaign, environment, finish, rig and mesh checks pass along with TypeScript and Vite build. Model packs are generated with Blender 4.3; editable, reproducible modelling source is bundled.
- Guard windup, locked aim, recovery, interrupt and shield vulnerability are integrated into the runtime; manual combat playthroughs, real-device frame rate and the live AI Studio preview remain acceptance items. These are articulated joint groups, not separate motion-capture or skeletal animation clips for each enemy. The 100 levels still reuse route archetypes and biome families.


## v1.9 exploration and coin-layout release
- `npm run test:exploration`: checks 853 generated coins across 96 stages, 84 distinct quantized start arrangements (including intentionally empty starts), deterministic placement, wall clearance, grounded side expedition objects, walkable route continuity, twelve rendered-object biome kits, three quest kinds, gate blocking/removal, quest progression and duplicate reward prevention, and older local-profile migration. Tests instantiate actual Three.js scene objects without a WebGL renderer.
- Existing model, terrain, campaign, shader and sculpt tests, TypeScript and production build pass. The available Chromium launcher had no browser binary, so real browser rendering, live AI Studio preview and physical mobile controls/performance are not verified for this release. Manual acceptance: levels 1, 2, 3, 4, 5, 19 and 100, walk behind start, talk to guide, enter cave, complete all three objective types, claim reward once, restart, and verify main progression and challenge-mode behavior.


## v2.0 continuous overworld and cave seal
- `npm run test:overworld`: checks 12 matching terrain patch seams (positions, normals, vertex colors), all regions reachable through 14,782 connected ground cells with every cave closed, 105 terrain-grounded coin positions, full closed footprints and reachable entrances in all 100 campaign cave plans, and actual regional cave collision at negative, ground and jump heights up to 50 units; checks legal front access, all 12 quest completions, duplicate reward prevention, and save migration.
- A headless engine-method harness constructed the actual continuous map, 12 guardian rigs, 36 guards and 105 coins; confirmed region changes preserve the same scene and player coordinates, completed twelve cave rewards, and restored defeated guardians. This harness invokes engine methods without a WebGL renderer and does not establish a real browser frame rate or a complete boss playthrough.
- Production build and automated regressions pass. Full real-time browser/AI Studio and physical phone testing remain outstanding (local Chromium executable missing). Manual acceptance: enter Explore open world, walk from Whisperwood through neighboring regions, verify no level reset, map marker, region lighting, obstacle and boss fights, saved pickup progress, and attempt repeated jumps/dodges over the cave before and after destroying its seal. Campaign and challenge selection remain available.

## v2.1 solid scenery
- Mesh-derived, height-aware spatial grid is captured before static rendering batches; movement checks are subdivided for sprint/dodge. Collision uses conservative world-axis bounds of substantial meshes, not triangle-perfect physics. Low cosmetic detail remains passable. Conflicting scenic groups are omitted to keep spawn, pickup and quest access clear. Rotating animated details retain their initial bounds.
- Collision regression checks solid obstacles, jump clearance, roof support, swept movement, all twelve procedural scenery families, safe starts and coin points, NPCs and intact/destroyed props. Overworld BFS uses actual terrain height. Browser/physical-device playtesting remains pending.

## v2.2 interactive physics
- `npm run test:physics` covers camera boom clipping and rooftop clearance, swept/damped impulse movement against actual mesh bounds, debris cap/bounce/lifetime cleanup, movable crate scene and collision position across all twelve procedural regional kits, interaction after displacement, destruction metadata, reset, and finite cave obstruction for the camera.
- Optional crates/pots move on the ground with boundary and mission clearance checks. Quest supply crates are fixed; debris has simplified gravity, bounce, angular velocity and static collision, not fragment-to-fragment rigid body contacts. Boss recoil is deliberately small. Camera uses conservative mesh bounds rather than pixel-perfect geometry.
- Run regression checks and production build. No actual GPU/browser or physical phone performance verification: the local Chromium wrapper has no executable.

## v2.3 tactical enemy and guardian AI
- `npm run test:ai` checks mesh-bound detours, cached pursuit, gaps/bridges, dynamic obstruction replanning, all 12 actual procedural biome scenes, distinct guardian signatures, rage wave timing and zone geometry. It also bundles the real engine and exercises its guard chase and 12 guardian signature/recovery state machines with headless Three.js objects, not a renderer.
- Navigation uses bounded local A* with collision-checked shortcuts; no movement across unsupported platforms. At most two new searches per combat frame; individual paths have a replan delay. Intentionally no enemy jumping across disconnected islands. Guardian variants share biome styles with varied timings/secondary orders, not 25 bespoke combat rigs. Existing cover uses conservative bounds; actual browser visuals, mobile frame-rate and full combat playthrough remain unverified.

## v2.4 tactical adventure
- `npm run test:tactics` verifies coordinated attack slots, stealth sight/noise, confirmed combo bonuses/expiry, mandatory intermediate boss form and safe extra sentinel positions across the twelve procedural region scenes. Real headless engine-method tests verify melee/ranged coordination, stealth noise alert, sentinel slam/volley and both boss transformations.
- New mobile Sneak button and desktop C toggle share the same state. Crouch is a scaled pose with unchanged collision height, not a dedicated skeletal crouch clip. Boss forms use existing rigs with timed transformation pulse, size and behavior changes, not separate sculpts. Mini-bosses reset with ordinary encounters; old storage schema remains unchanged. Physical mobile/live AI Studio rendering and full campaign playthrough are pending.

## v2.5 – Guardian sculpt and cinematic upgrade
`art/build_boss_forms.py` uses Blender 4.3 to generate 12 local packs with Form2, Form3 and Sentinel roots. The original biome bosses supply Form1. Awakened/final forms add species-specific geometry (branches, volcanic spines, icing, crystal fans, wings, blades, tusks, headdresses, coral, spectral mantles, fossil plates and solar panels). Dedicated sentinels have independent clay sculpts, names, face and arm articulation. These are Blender-scripted meshes with runtime joint animation, not manually sculpted studio film assets or newly motion-captured skeleton clips.

The in-engine 2.65-second transformation animates anticipation, lift, mesh reveal at 46%, squash/stretch, arms, expanding energy rings, orbiting fragments, particles and a collision-aware orbit shot (movement/camera input cancels the shot). Reduced motion and compatibility use a 0.92-second reveal without a forced orbit. The old body is detached, so only one boss sculpt is rendered. Returning to the boss or resetting a fight restores Form1. Combat pauses during the transformation; existing phase thresholds and AI remain. `npm run test:boss-models` checks GLB geometry, articulation, clone fitness, timing and actual engine body swapping/reset.

## v2.6 – Phase 1 graphics
The original forest miniature set is generated by `art/build_forest_detail.py` and loaded from `public/models/forest-detail.glb`. Three original meshes (treehouse, cottage, well) replace selected forest props without changing mission placement. Existing biomes keep their original unique sets. Rendered Blender previews are checked separately from WebGL gameplay.

`climate.ts` supplies a deterministic 360-second clock and 105-second local weather cycle; light, fog, sky, particles and clouds respond to time and biome. The wardrobe lighting selection persists; old saves default to automatic. Rain/storm wetness affects surface pigment and roughness, with no gameplay damage or physical flooding. Reduced-motion suppresses the storm light pulse and reduces moving decoration. `water.ts` uses spatial domains rather than repeated stripes; reflection is sky-based PBR, not real-time mirror reflections. Decorative water ribbons follow the heightfield with no collider changes. Low graphics limits effects; High uses richer shader sampling, SSAO, softened shadows and subtle highlight glow. All models and effects are local. Studio-film fidelity and real-device frame rate need visual/playtest validation.
