import assert from 'node:assert/strict';

// Use the loaded display-free engine, including production assets and colliders.
export function checkVillage(game, tick, hud, storage) {
  const p = game.player.position,
    profile = game.profile,
    s = profile.village,
    bag = profile.adventure;
  const warp = (x, z) => {
    p.set(x, game.heightAt(x, z), z);
    game.velX = game.velZ = game.vy = 0;
    game.grounded = true;
    game.syncOverworld();
    game.adventureTick();
    game.emitHud(true);
  };
  const use = (x, z, expected) => {
    warp(x, z);
    assert.ok(!game.wallBlocked(x, z, p.y), expected + ' interaction spot must be walkable');
    assert.match(hud().village.action, expected);
    game.interact();
  };
  assert.equal(game.camps.size, 12);
  // Single connected walk from the mainland spawn, with all cages still sealed.
  const [sx, , sz] = game.currentStage().spawn;
  const queue = [[sx, sz]],
    reached = new Set([sx + ',' + sz]);
  for (const [x, z] of queue) {
    const h = game.heightAt(x, z);
    for (const [dx, dz] of [
      [0.5, 0],
      [-0.5, 0],
      [0, 0.5],
      [0, -0.5],
    ]) {
      const u = x + dx,
        v = z + dz,
        key = u + ',' + v;
      if (reached.has(key)) continue;
      const y = game.heightAt(u, v);
      if (y < -0.1 || Math.abs(y - h) > 0.18 || game.wallBlocked(u, v, y)) continue;
      const theme = game.overworld.region(u, v).plan.theme;
      if (game.camps.get(theme).blocks(u, v, y)) continue;
      reached.add(key);
      queue.push([u, v]);
    }
  }
  assert.ok(reached.has('-76,0'), 'village bridge reachable from spawn');
  for (const [theme, camp] of game.camps) {
    const {cage, posts} = camp.layout;
    for (const pt of [cage, ...posts])
      assert.ok(!game.overworld.blocked(pt.x, pt.z, pt.h), theme + ' placement');
    assert.ok(camp.blocks(cage.x, cage.z, cage.h));
    assert.ok(
      queue.some(([x, z]) => Math.hypot(cage.x - x, cage.z - z) < 1.65),
      theme + ' cage access',
    );
  }
  // Cross the bridge using the regular movement and camera controllers.
  game.trackQuest('village');
  assert.equal(hud().trail.label, 'West bridge');
  warp(-71, 0);
  game.orbitYaw = game.orbitYawTarget = 0;
  game.setJoystickVector(-1, 0);
  for (let i = 0; i < 94; i++) tick();
  game.setJoystickVector(0, 0);
  assert.ok(p.x < -75.5 && p.y >= 0, 'bridge crossing ' + p.toArray());
  assert.equal(hud().village.home, true);
  assert.equal(hud().trail.label, 'Village supplies');
  game.trackQuest('pond');
  assert.equal(hud().trail.label, 'Pond');
  game.trackQuest('village');
  use(-77.4, 1, /parcel/);
  use(-86, -4, /Build Acorn/);
  assert.ok(game.wallBlocked(-86, -6, 0) && game.cameraBlocked(-86, 1, -6));
  game.health = 1;
  use(-86, -4, /Rest/);
  assert.equal(game.health, game.maxHealth());
  use(-79, 5, /Plant/);
  s.seeds[0] -= 36000;
  use(-79, 5, /Harvest/);
  use(-88, 4.6, /Cast/);
  warp(-81, 0);
  assert.equal(game.village.fishing.bite, 0);
  use(-88, 4.6, /Cast/);
  game.time = game.village.fishing.bite + 0.3;
  use(-88, 4.6, /Reel/);
  assert.equal(s.fish, 1);
  use(-92.6, 2.45, /Tame/);
  assert.ok(profile.pets.includes('dragon') && s.bond === 1);
  warp(-96, 0);
  game.toggleMount();
  assert.equal(game.mounted, 'dragon');
  assert.ok(!game.rideSafe(-100, 0));
  game.keys[' '] = true;
  for (let i = 0; i < 120; i++) tick();
  game.keys[' '] = false;
  assert.ok(game.rideSafe(-100, 0) && game.rideSafe(-106, -5) && !game.rideSafe(-117, 3));
  p.set(-101, 6.8, 0);
  game.toggleMount();
  assert.ok(game.mounted, 'cannot step off above a gap');
  p.set(-106, 6.8, -7.65);
  game.toggleMount();
  assert.ok(game.mounted, 'no landing inside a landmark');
  p.set(-106, 6.8, -5);
  game.toggleMount();
  assert.equal(p.y, 5.3);
  assert.ok(game.wallBlocked(-101, -5, 9), 'no jump bypass');
  use(-106, -5, /fragment/);
  game.interact();
  assert.deepEqual(s.stars, [0]);
  Object.assign(bag.materials, {wood: 10, ore: 5, crystal: 3, clay: 6});
  use(-94, 4.8, /Build Dragon/);
  use(-79.6, -4, /Build Berry/);
  use(-94, -4, /Build Star/);
  s.berries = 8;
  s.fish = 3;
  for (let i = 0; i < 5; i++) use(-92.6, 2.45, /Feed/);
  assert.equal(s.bond, 6);
  for (const [x, z] of [
    [-117, 3],
    [-128, -4],
  ])
    use(x, z, /fragment/);
  game.toggleAdventure();
  game.adventureCommand('shape', 'dawnblade');
  game.toggleAdventure();
  assert.ok(!s.legends.length, 'remote crafting denied');
  use(-94, -4, /Use star forge/);
  assert.ok(hud().village.atForge && game.adventurePanel);
  game.adventureCommand('shape', 'dawnblade');
  assert.equal(game.wardrobe.weapon, 'dawnblade');
  assert.equal(game.equipMeshes.dawnblade.visible, true);
  game.adventureCommand('track', 'rescue');
  assert.ok(!game.paused && hud().trail.choice === 'rescue');
  const camp = game.camp(),
    q = camp.layout.cage;
  const near = Array.from({length: 8}, (_, i) => [
    q.x + Math.cos((i * Math.PI) / 4) * 1.27,
    q.z + Math.sin((i * Math.PI) / 4) * 1.27,
  ]).find(([x, z]) => !game.wallBlocked(x, z, game.heightAt(x, z)));
  assert.ok(near);
  warp(...near);
  game.interact();
  assert.ok(!s.rescued.length);
  game.updateWardrobe('pet', 'dragon');
  const coins = profile.coins;
  for (let wave = 1; wave <= 2; wave++) {
    assert.ok(camp.status.includes(wave + '/2'));
    game.time += 2.4;
    game.adventureTick();
    assert.equal(camp.enemies.filter((e) => e.alive).length, 2);
    game.newWorldTick(0.016, false);
    for (const foe of camp.enemies) {
      const {x, z} = foe.g.position;
      warp(x + 0.11, z);
      game.petReady = 0;
      game.sneaking = true;
      const hp = foe.hp;
      game.petAttack();
      assert.equal(foe.hp, hp);
      game.sneaking = false;
      game.petAttack();
      assert.ok(foe.hp < hp, 'pet hit');
      const remaining = foe.hp;
      game.petAttack();
      assert.equal(foe.hp, remaining, 'pet cooldown');
      if (foe.alive) {
        game.time += 6;
        game.petAttack();
      }
      assert.ok(!foe.alive);
    }
    game.newWorldTick(0.5, false);
    game.adventureTick();
  }
  assert.equal(profile.coins, coins);
  assert.ok(!profile.rewardClaims.includes('guard:102:-1'));
  use(near[0], near[1], /Free/);
  game.interact();
  assert.equal(profile.coins, coins + 18);
  assert.deepEqual(s.rescued, ['forest']);
  assert.ok(!camp.blocks(q.x, q.z, q.h));
  assert.equal(hud().village.price, 4);
  const elite = game.currentStage().enemies.find((e) => e.role === 'elite' && e.region === 'forest');
  elite.hp = 1;
  warp(elite.x + 0.1, elite.z);
  game.petReady = 0;
  game.petAttack();
  assert.deepEqual(s.opals, ['forest']);
  const saved = JSON.parse(storage.get('claytopia.explorer.v2')).village;
  assert.deepEqual(saved, s);
  game.reset();
  assert.ok(!game.camp().root.visible && game.profile.village.bond === 6);
  console.log(
    'Bridge walk, 12 rescue camps, village interactions, flight, crafting, raider combat, pet cooldowns, opals and persistence passed.',
  );
}
