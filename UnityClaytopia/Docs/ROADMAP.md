# Phase delivery plan

This branch is a native rewrite, alongside the fixed web game. Its foundation and gameplay code are ready for first editor import, not a fully tested commercial release.

| Phase | Current source | Exit criteria / next increment |
|---|---|---|
| 1 Native Android | Unity 6 project, scene setup, URP configuration, local persistence, ARM64 test build menu | Import in Unity; compile; run on Motorola Edge 40; profile cold start, graphics compatibility, resuming and memory |
| 2 Art & cinematics | Clay pigment/fingerprint textures, 3D procedural characters and props, shadows, orbit camera, simple procedural limb motion and chapter panels | Replace primitives with original sculpted meshes, rig + blend trees, terrain/lighting polish, detailed water/weather, camera sequences, particles and measured performance |
| 3 Characters & combat | Six heroes, weapons, character bonuses, light/heavy/dodge/block/skill, pets and progression | Per-hero custom attacks/rigs, wall climb, full unlockable skill tree, weapon crafting/upgrades, accessibility and combat balancing |
| 4 Story & content | 100 deterministic generated levels, ten themed kingdoms, chapter objectives, stars and checkpoints | Build individually authored layouts, puzzles, optional routes, NPC dialogue/side quests, cinematic cutscenes and endings; test every level is completable |
| 5 Guardians & modes | Guardian phase logic, projectile attacks, six modes, companion effects and treasure mode | Unique boss models/animations and attacks, bespoke arenas, pet evolution, survival pacing, levels and mode balancing |
| 6 Engagement & commerce | Offline wardrobe, earned coins, daily login, missions, rank and best records | Achievements, weekly missions, seasonal content, verified Play purchases, AdMob and consent |
| 7 Online | No live backend or matchmaking | Auth, cloud save, server verification, global leaderboards, co-op/PvP with room/match authority and anti-cheat. Avoid public secrets. |
| 8 Release | Test-build tooling and manual QA plan | Device coverage, Android release signing, Play internal testing, privacy/Data Safety, store listing, QA and opt-in release decision |

## Monetization integration contract
The previous WebView SDK bridge does not carry over to Unity. Do not enable real money until the game is stable. Install official Google Mobile Ads Unity plugin and Unity IAP compatible with chosen editor version, then configure real AdMob app/ad-unit IDs and UMP consent, use test ads/registered test devices, and set up Play Console one-time products. Reconcile previous SKUs if keeping the original Play identity: premium_weapons, premium_outfits, remove_ads. Distinguish local earned-coin unlocks from purchased entitlements. Require verified receipt/server entitlement and acknowledgment before granting goods; restore purchases; handle pending/refunds/revocations. Reward only on earned ad callback. Prefer optional rewards and minimal interstitial frequency, never interrupt combat. Complete audience/Families review if kids are targeted. Monetization is not a source of guaranteed revenue.

## Online scope
Keep single-player offline playable. Choose region/hosting and privacy design before adding authentication. Use server-authoritative rewards and match state, rate-limited requests and protected account IDs, avoid shipping backend credentials. Online cloud save, daily missions and leaderboards must use trusted server time; current offline date-based rewards are intentionally client-side and cannot be trusted for real-value rewards.
