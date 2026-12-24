# Claytopia Adventure — native Unity migration (0.1.0)

**Development prototype, not a released Android app.** The repository's existing React/Three.js game is unchanged. This new Unity project is self-contained; open this directory, not the repository root. It does not use WebView, a browser runtime, React, or Three.js.

## Run in Unity

1. Install Unity Hub, then Unity 6.0 LTS (project baseline 6000.0.43f1; for production use a supported patched 6000.0 release and test the upgrade).
2. Add modules **Android Build Support**, **Android SDK & NDK Tools**, and **OpenJDK**.
3. In Unity Hub select Add > Add project from disk; choose `UnityClaytopia`.
4. Wait for package import (URP 17.0.3). The first-import initializer generates a scene, URP renderer/pipeline and material. If needed, run **Claytopia > Setup project**, then **Claytopia > Open adventure**.
5. Press Play. Select Continue story. No external asset downloads are required beyond Unity's packages.
6. If the Unity package importer fails, resolve that error first. Ensure Project Settings > Player > Active Input Handling is Input Manager (Old); restart the editor if asked. If automatic URP creation fails, inspect the console, confirm Universal RP 17 is installed, create an URP asset with Universal Renderer in Assets > Create > Rendering, and assign it in Project Settings > Graphics and Quality, then retry setup.

The runtime uses generated miniature meshes, surface textures, dynamic shadows and fog. No proprietary game assets are included. Models are primitive-based procedural sculpts, not authored cinematic models or motion-capture rigs.

## Features in this increment

- Three-dimensional mobile/desktop controller with double jump, sprint, dodge, blocking, light combos, heavy and special attacks, follow/orbit/zoom camera and checkpoints.
- 100 reproducible generated story stages, 10 art themes, 10 guardian encounters, moving platforms, hazards, coins, three power-ups. Layouts use seeded variation; they are **not 100 bespoke hand-designed scenes**.
- Boss telegraph, recovery, health-based phases, increasingly wide/fast attacks and projectile fans.
- Six unlockable heroes and their bonuses, five outfits, five weapons, four optional companions, offline coin unlocks.
- Six selectable game modes: Story, Survival, Boss Rush, Time Trial, Treasure Hunt, Endless (chained stages).
- Chapter dialogue panels, local progression with XP/ranks, stars, best times, daily login rewards, daily missions and challenge records.
- URP settings and mobile test build tooling; three graphics presets. Intended performance is not benchmarked.
- No music/sound included. No external accounts or payments are called.

### Controls
Desktop: WASD/arrows, Space jump twice, Shift sprint, F light combo, G heavy, E skill, Q dodge, left Ctrl block, right-mouse drag orbit, wheel zoom, Esc pause.
Mobile: left thumb movement; drag middle/right upper world for orbit; action buttons in lower right; hold Block. Landscape.

## Build a debug APK
Menu **Claytopia > Build Android test APK** (requires installed modules). The script requests ARM64 IL2CPP and OpenGLES3; output is `Builds/Android/Claytopia-Unity-Test.apk`. Install with USB debugging using `adb install -r Builds/Android/Claytopia-Unity-Test.apk` or use Build And Run. The test package ID `com.claytopia.adventure.unitytest` intentionally differs from the earlier Android package, so it can coexist without replacing the user's fixed game. Old browser/Android progress is not migrated.

For commercial release: after device testing, choose the original package ID only if this is an update to your existing store listing, migrate progress as applicable, increment the original versionCode, use original upload-key identity, and enable Build App Bundle in Android Build Profiles. Configure current Play SDK requirements and signing locally. Never commit signing files.

## Validation status

The repository contents are assembled as source. Unity Editor and Android build support were not available in the authoring environment. No C# compilation, URP import, APK/AAB build, actual FPS, emulator or physical-device gameplay has been verified. First run the QA checklist in `Docs/QA.md`. Run the editor setup validation from a licensed editor if desired:
```
Unity -batchmode -quit -projectPath <absolute-path-to-UnityClaytopia> -executeMethod Claytopia.Editor.ClaytopiaSetup.ValidateProject -logFile unity-validation.log
```
Passing the setup command is not a gameplay test.

## Roadmap
Read `Docs/ROADMAP.md` for implemented vs deferred features, production monetization and multiplayer prerequisites.
