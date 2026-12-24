# First import and device acceptance

Not executed in the authoring environment. Record Unity version, device, Android version, logs and result for each case.

- [ ] Fresh clone: open UnityClaytopia, package restore completes, no compile errors, generated scene and URP assets present.
- [ ] Editor Play: main menu, start a level, camera orbit/zoom, WASD, jump/double jump, checkpoints and fall damage.
- [ ] Mobile landscape: multi-touch movement can be combined with jump/attack/dodge; camera drag and pause buttons work, safe-area fit on curved/notched device.
- [ ] Each of 100 levels: complete from initial spawn; every gap reachable, moving platforms correctly support player, checkpoint places player on safe ground; portal cannot be used before a required boss or emeralds.
- [ ] Every world: proper themes, materials not pink, shadow quality and FPS presets work, no missing meshes.
- [ ] Combat: health, blocking, cooldowns, heavy and special, boss transitions/telegraph/spread attacks, defeat/retry.
- [ ] Wardrobe: unlock/charge once/equip/persist, each hero bonus, each pet effect and weapon; no real-money UI misleadingly grants an item.
- [ ] Story: locked levels, completing unlocks next, boss crystal only once, all 10 worlds complete, final state; replay stars and best times update.
- [ ] Challenge modes: Survival waves and reset, Boss Rush 10 encounters, Time Trial timeout, Treasure Hunt all 3 gems, Endless transitions.
- [ ] Daily login and missions: claim once per UTC day, restart app, advance date and observe reset (offline date is user-controlled).
- [ ] Motorola Edge 40: sideload native test APK; 10 cold starts, background/resume, airplane mode, system back, pause, restart, memory/thermal/FPS after 20 minutes. Collect Logcat on failure.
- [ ] Build signing: separate test package; verify Play release app identity, version code, original upload signing key and signed AAB only after device acceptance.
- [ ] Revenue: perform consent, receipt verification, reward callbacks and refund tests only after production SDK integration.
