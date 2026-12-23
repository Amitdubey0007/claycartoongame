# Claytopia Adventure (React + Three.js)

A React, TypeScript, Vite, and Three.js rewrite of the imported Android **Claytopia Adventure** game.

## Features Ported
- **25 playable clay worlds across 5 chapters**: Golden Sprout Meadow, Mushroom Reef, Terracotta Canyon, Frosted Peaks, and 21 themed expansion worlds (`forest`, `lava`, `candy`, `crystal`, `sky`, `castle`).
- **10 bosses** with multi-phase combat (approach, windup, attack, stunned, enraged, ground slam ring, charge warning, projectiles).
- **Handmade plasticine visuals**: Procedural fingerprint bump & mottled pigment textures, rounded lathe terrain, instanced static mesh batching, contact shadows, particles, bees, and snail.
- **Controls**: Keyboard (`WASD`/Arrows, `Space` jump, `Shift` sprint, `F` attack, `Q` dodge, `V` camera toggle, `Esc` pause), mouse/touch drag orbit camera, scroll zoom, and mobile virtual joystick + touch action buttons.
- **Wardrobe & settings**: Selectable coats, hats, accessories (red scarf, explorer goggles, none), weapons (Sprout Blade, Clay Hammer, Star Wand, plus locked premium packs), and graphics quality (`low`, `medium`, `high`).
- **Persistence & audio**: Completed levels and wardrobe settings saved in `localStorage`; procedural Web Audio API sound effects with mute toggle.
- **Compatibility mode**: Append `?compat=1` to run with lower pixel ratio and shadows disabled; WebGL context loss displays a retry option.

## Stubbed / Omitted (Native Android SDKs)
- **Google Play Billing, AdMob, and UMP consent** (`Monetization.java`) are replaced with a TODO placeholder in `src/game/store.ts`. The Clay Shop UI remains accessible and shows products as unavailable on the web without fake purchases or fake ad rewards.
- **Android WebView shell** (`MainActivity.java`) is replaced by the React app shell (`src/App.tsx`).

## Development
```bash
npm install
npm run dev
```

Runs on port `3000` (`http://0.0.0.0:3000`).

## Build & Type Check
```bash
npm run lint
npm run build
```

## License
Three.js is licensed under the MIT License (see `LICENSE`).
