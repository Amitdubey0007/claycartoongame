// Optional real-browser acceptance run. Use a disposable browser context.
// Run against a local production preview, never a user's browser profile.
import assert from 'node:assert/strict';

export async function checkBrowser(page, base = 'http://127.0.0.1:3000/') {
  const errors = [],
    models = new Set(),
    audio = [];
  page.setDefaultTimeout(60_000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('Clay asset fallback')) errors.push(m.text().slice(0, 500));
  });
  page.on('response', (r) => {
    const name = new URL(r.url()).pathname;
    if (r.status() >= 400) errors.push(name + ' ' + r.status());
    if (name.endsWith('.glb')) models.add(name);
    if (name.endsWith('.wav')) audio.push(name);
  });
  await page.addInitScript(() => {
    if (!localStorage.getItem('claytopia.explorer.v2')) {
      localStorage.setItem('claytopia.explorer.v2', JSON.stringify({completedStages: [2]}));
    }
  });
  const el = (s) => page.locator(s);
  const fit = async (s) =>
    assert.ok(
      await el(s).evaluate((e) => e.scrollWidth <= e.clientWidth + 2),
      s + ' has horizontal overflow',
    );
  const separate = async (a, b) => {
    const r = await el(a).boundingBox(),
      t = await el(b).boundingBox();
    assert.ok(
      r &&
        t &&
        (r.y + r.height <= t.y || t.y + t.height <= r.y || r.x + r.width <= t.x || t.x + t.width <= r.x),
      a + ' overlaps ' + b,
    );
  };
  await page.goto(base);
  await el('#world canvas').waitFor();
  await el('#overlay summary').click();
  assert.equal(models.size, 11);
  assert.equal(await el('.save-warning').count(), 0);
  assert.equal(await el('.book-tabs button').last().getAttribute('aria-pressed'), 'true');
  await el('button[aria-label="Claim Acorn crown"]').click();
  await el('.book-tabs button').first().click();
  await el('button[aria-label="Claim First steps"]').click();
  await el('#overlay summary').click();
  const profile = () => page.evaluate(() => JSON.parse(localStorage.getItem('claytopia.explorer.v2')));
  const prize = await profile();
  assert.equal(prize.xp, 15);
  assert.equal(prize.coins, 10);
  assert.equal(prize.adventure.materials.wood, 3);
  console.log('Normal WebGL startup, 11 GLBs, badge and guardian claims passed.');
  await el('#menuCustomize').click();
  await fit('#wardrobePanel .modal');
  await el('[aria-label="Combat difficulty"]').selectOption('expert');
  await el('#opt-graphics').selectOption('low');
  await el('#wardrobeClose').click();
  await el('#resume').click();
  await page.getByRole('button', {name: 'Begin level 1'}).click();
  await el('.story-skip').click();
  await el('.lesson').waitFor();
  console.log('Campaign entered.');
  await page.keyboard.down('w');
  await page.waitForFunction(() => document.querySelector('.lesson strong')?.textContent === 'Double jump');
  await page.keyboard.up('w');
  await el('.lesson button').first().click();
  await el('.lesson').waitFor({state: 'detached'});
  await page.keyboard.press('Escape');
  await el('#overlay').waitFor();
  assert.deepEqual(errors, []);
  assert.ok(audio.includes('/audio/clay-foley.wav'));
  console.log('Campaign, cutscene, movement lesson, skip, audio request and pause passed.');

  // Walking forward can collect coins. Each adds 1 coin and 1 XP.
  const beforeReload = await profile();
  assert.equal(beforeReload.xp, 15 + beforeReload.dailyCoins);
  assert.equal(beforeReload.coins, 10 + beforeReload.dailyCoins);
  await page.setViewportSize({width: 390, height: 844});
  await page.goto(base + '?compat=1');
  await el('#world canvas').waitFor();
  const save = await profile();
  assert.equal(save.xp, beforeReload.xp);
  assert.equal(save.coins, beforeReload.coins);
  assert.equal(save.adventure.materials.wood, 3);
  assert.ok(
    save.guide.skipped && save.guide.claimed.includes('sprout') && save.guide.claimed.includes('seal-forest'),
  );
  await el('#menuCustomize').tap();
  await fit('#wardrobePanel .modal');
  assert.equal(await el('[aria-label="Combat difficulty"]').inputValue(), 'expert');
  await el('.training-settings button').first().tap();
  await el('#wardrobeClose').tap();
  console.log('Mobile wardrobe and reload passed.');
  await el('.open-world-start').tap();
  await el('.map-target').waitFor();
  await el('[aria-label="Pin Starfall Basin"]').tap();
  await page.waitForFunction(() => document.querySelector('.trail select')?.value === 'pin');
  await el('.trail select').selectOption('shop');
  await page.waitForFunction(() => document.querySelector('.trail strong')?.textContent.includes('Trader'));
  await el('.compact-quests button').first().tap();
  await el('.quest-details').waitFor();
  await el('.compact-quests button').first().tap();
  console.log('Touch input, map pin and tracker passed.');
  await el('.adventure-quick-buttons button').filter({hasText: 'Village'}).tap();
  await page.waitForFunction(() => document.querySelector('.trail select')?.value === 'village');
  await el('.adventure-quick-buttons button').filter({hasText: 'Pack'}).tap();
  await el('[aria-label="Inventory tabs"] button').filter({hasText: 'village'}).tap();
  await el('.hearth-banner').waitFor();
  assert.equal(await el('.hearth-plans strong').count(), 4);
  await el('.hearth-journal button').filter({hasText: 'Track rescue'}).tap();
  await page.waitForFunction(() => document.querySelector('.trail select')?.value === 'rescue');
  console.log('Touch village guide, construction plans and rescue tracking passed.');
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [360, 740],
    [740, 360],
    [800, 360],
    [568, 320],
    [915, 412],
  ]) {
    await page.setViewportSize({width, height});
    await separate('.coinpanel', '.world-map');
    await separate('.objective', '.world-map');
    await separate('#joystick', '.touchJump');
    await separate('.touchJump', '.buttons');
    await separate('#joystick', '.buttons');
    await separate('.touchJump', '.world-map');
    await separate('#joystick', '.objective');
    await separate('.buttons', '.world-map');
    await fit('.objective');
    await fit('.world-map');
  }
  assert.deepEqual(errors, []);
  await el('.tool-toggle').tap();
  await el('#islandSwitch').waitFor();
  const muted=await el('#sound').getAttribute('aria-pressed');
  await el('#sound').tap();
  await el('#play-tools').waitFor({state:'hidden'});
  assert.notEqual(await el('#sound').getAttribute('aria-pressed'),muted);
  await el('#pause').tap();
  await el('#overlay').waitFor();
  assert.deepEqual(errors, []);
  console.log('Reload, touch controls, pin, trader, tools, pause and seven viewport sizes passed.');
}

if (import.meta.main) {
  const {chromium} = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({hasTouch: true, viewport: {width: 960, height: 600}});
    await checkBrowser(page, process.argv[2]);
  } finally {
    await browser.close();
  }
}
