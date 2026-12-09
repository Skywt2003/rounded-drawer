import samples from '../evidence/all-iphone-26/safari-viewport-samples.json' with { type: 'json' };
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inferEnvironment, isSafari } from '../src/lib/detection.ts';
const safari = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) Version/26.5 Mobile/15E148 Safari/604.1';
const screen = {width: 402, height: 874, dpr: 3};
const metrics = {userAgent: safari, portrait: true, largeViewportHeight: 754, smallViewportHeight: 714, viewportWidth: 402, scale: 1, standalone: false};
test('Compact match enables known corner profile with both required conditions', () => {
  const env = inferEnvironment(screen, metrics);
  assert.equal(env.underToolbar, true);
  assert.equal(env.ios26OrAbove, true);
  assert.equal(env.mode, 'compact');
  assert.equal(env.topInset, 62);
  assert.equal(env.toolbarSideInset, 34);
  assert.ok(env.device.models.length > 1);
});
test('iOS 26 eligibility uses the Safari version instead of its frozen OS token', () => {
  const old = inferEnvironment(screen, {...metrics, userAgent: safari.replace('Version/26.5', 'Version/18.7')});
  assert.equal(old.safari, true);
  assert.equal(old.ios26OrAbove, false);
  assert.equal(old.underToolbar, false);
  assert.equal(old.toolbarSideInset, null);
  const chrome = inferEnvironment(screen, {...metrics, userAgent: safari.replace('OS 18_7', 'OS 26_0').replace('Version/', 'CriOS/')});
  assert.equal(chrome.ios26OrAbove, true);
  assert.equal(chrome.underToolbar, false);
  assert.equal(chrome.toolbarSideInset, null);
  const future = inferEnvironment(screen, {...metrics, userAgent: safari.replace('Version/26.5', 'Version/27.0')});
  assert.equal(future.ios26OrAbove, true);
});
test('unsupported geometry and non-Safari fail closed', () => {
  for (const overrides of [{standalone: true}, {scale: 2}, {portrait: false}, {smallViewportHeight: 730}]) {
    const env = inferEnvironment(screen, {...metrics, ...overrides}, 0);
    assert.equal(env.mode, 'unknown');
    assert.equal(env.underToolbar, false);
    assert.equal(env.topInset, null);
    assert.equal(env.toolbarSideInset, null);
  }
  const other = inferEnvironment(screen, {...metrics, userAgent: safari.replace('Version/', 'CriOS/')});
  assert.equal(other.safari, false);
  assert.equal(other.mode, 'not-applicable');
  assert.equal(other.underToolbar, false);
  assert.equal(other.toolbarSideInset, null);
  const unmatched = inferEnvironment({...screen, width: 401}, metrics);
  assert.equal(unmatched.underToolbar, false);
  assert.equal(unmatched.toolbarSideInset, null);
});
test('desktop Safari is Safari, but not a known toolbar geometry', () => {
  assert.equal(isSafari('Mozilla/5.0 (Macintosh) Version/26.5 Safari/605.1.15'), true);
  assert.equal(inferEnvironment(screen, {...metrics, userAgent: 'Mozilla/5.0 (Macintosh) Version/26.5 Safari/605.1.15'}).mode, 'unknown');
});

test('classifies all captured viewport states and enables all three recognized modes', async () => {
  const { readFile } = await import('node:fs/promises');
  assert.equal(samples.length, 279);
  const offsets = (await readFile(new URL('../evidence/all-iphone-26/safari-screen-offsets.csv', import.meta.url), 'utf8')).trim().split(/\r?\n/).slice(1).map(line => line.split(','));
  const widths = (await readFile(new URL('../evidence/all-iphone-26/safari-toolbar-widths.csv', import.meta.url), 'utf8')).trim().split(/\r?\n/).slice(1).map(line => line.split(','));
  assert.equal(widths.length, 93);
  for (const { groundTruth, model, state, sample } of samples) {
    const env = inferEnvironment({ width: sample.screen.width, height: sample.screen.height, dpr: sample.dpr }, {
      userAgent: sample.userAgent, portrait: sample.portrait,
      largeViewportHeight: sample.lvh, smallViewportHeight: sample.svh,
      viewportWidth: sample.inner.width, scale: sample.visual.scale,
      standalone: sample.standalone, visualViewportHeight: sample.visual.height,
      visualViewportOffsetTop: sample.visual.offsetTop,
    });
    const expected = groundTruth.toLowerCase();
    assert.equal(env.mode, expected, `${model} ${state} ${expected}`);
    assert.equal(env.underToolbar, true, `${model} ${state} eligibility`);
    const matchingOffset = offsets.find(row => row[0] === model && row[2] === expected && row[3] === state);
    assert.ok(matchingOffset, `${model} ${state} offset sample`);
    assert.ok(env.topInset !== null);
    assert.ok(Math.abs(env.topInset - Number(matchingOffset[12])) <= 1, `${model} ${state} ${expected} origin: ${env.topInset} != ${matchingOffset[12]}`);
    assert.equal(env.visibleBottom, sample.visual.height + sample.visual.offsetTop);
    const measuredWidth = widths.find(row => row[0] === model && row[4] === expected);
    assert.ok(measuredWidth, `${model} ${expected} toolbar width sample`);
    assert.ok(env.toolbarSideInset !== null);
    for (const edge of measuredWidth.slice(7, 9)) {
      assert.ok(Math.abs(env.toolbarSideInset - Number(edge)) <= 0.5,
        `${model} ${state} ${expected} side inset: ${env.toolbarSideInset} != ${edge}`);
    }
  }
});

{
  const userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1';
  const coverScreen = {width: 466, height: 678, dpr: 3};
  const innerScreen = {width: 669, height: 951, dpr: 3};
  const measured = {userAgent, portrait: true, scale: 1, viewportWidth: 382,
    smallViewportHeight: 580, largeViewportHeight: 617.65625, visualViewportHeight: 580};

  const cover = inferEnvironment(coverScreen, measured);
  assert.equal(cover.mode, 'duo-cover-portrait');
  assert.equal(cover.underToolbar, true);
  assert.equal(cover.screenWidth, 466);
  assert.equal(cover.toolbarRail, 84);
  assert.equal(cover.topInset, 0);
  assert.equal(cover.duoToolbar, 'bottom');

  const topMetrics = {...measured, smallViewportHeight: 590,
    largeViewportHeight: 678, visualViewportHeight: 590};
  const topCover = inferEnvironment(coverScreen, topMetrics);
  assert.equal(topCover.duoToolbar, 'top');
  assert.equal(topCover.underToolbar, true);
  assert.equal(topCover.topInset, 88);
  assert.equal(topCover.toolbarRail, 84);
  assert.equal(inferEnvironment(coverScreen, {...topMetrics,
    visualViewportHeight: 616, visualViewportOffsetTop: 0}).topInset, 62);


  const coverLandscape = {...measured, portrait: false, viewportWidth: 594,
    smallViewportHeight: 368, largeViewportHeight: 405.65625, visualViewportHeight: 368};
  const railRight = inferEnvironment(coverScreen, {...coverLandscape, orientation: 'landscape-secondary'});
  const railLeft = inferEnvironment(coverScreen, {...coverLandscape, orientation: 'landscape-primary'});
  assert.equal(railRight.screenWidth, 678);
  assert.equal(railRight.screenHeight, 466);
  assert.equal(railRight.toolbarRail, 84);
  assert.equal(railRight.mirroredCover, false);
  assert.equal(railLeft.mirroredCover, true);
  assert.deepEqual(railRight.profile.left, cover.profile.right);
  assert.deepEqual(railLeft.profile.right, cover.profile.left);
  assert.equal(inferEnvironment(coverScreen, coverLandscape).underToolbar, false);

  for (const orientation of ['landscape-primary', 'landscape-secondary'] as const) {
    const topLandscape = inferEnvironment(coverScreen, {...coverLandscape, orientation,
      smallViewportHeight: 378, largeViewportHeight: 466, visualViewportHeight: 378});
    assert.equal(topLandscape.duoToolbar, 'top');
    assert.equal(topLandscape.topInset, 88);
    assert.equal(topLandscape.underToolbar, true);
    assert.equal(topLandscape.mirroredCover, orientation === 'landscape-primary');
  }


  // Switching panels can leave screen.width and screen.height on the outer panel.
  const innerMetrics = {...measured, portrait: false, viewportWidth: 951,
    smallViewportHeight: 537, largeViewportHeight: 620, visualViewportHeight: 537};
  const inner = inferEnvironment(coverScreen, innerMetrics);
  assert.equal(inner.mode, 'duo-inner-landscape');
  assert.equal(inner.underToolbar, true);
  assert.equal(inner.topInset, 132);
  assert.equal(inner.toolbarRail, 0);
  assert.equal(inner.screenHeight, 669);
  assert.equal(inner.profile.id, 'iPhone Duo (inner screen)');
  assert.equal(inferEnvironment(innerScreen, {...innerMetrics, visualViewportHeight: 620}).topInset, 49);

  const portrait = inferEnvironment(coverScreen, {...measured, viewportWidth: 669,
    smallViewportHeight: 818.984375, largeViewportHeight: 902, visualViewportHeight: 818.984375});
  assert.equal(portrait.mode, 'duo-inner-portrait');
  assert.equal(portrait.underToolbar, true);
  assert.equal(portrait.screenHeight, 951);
  assert.equal(portrait.topInset, 132.015625);

  // Unmeasured windows and unstable geometry stay clipped to their own viewport.
  const split = inferEnvironment(innerScreen, {...measured, viewportWidth: 385,
    smallViewportHeight: 571, largeViewportHeight: 609});
  assert.equal(split.mode, 'duo-inner-window');
  assert.equal(split.underToolbar, false);
  assert.equal(inferEnvironment(coverScreen, {...measured, scale: 1.2}).underToolbar, false);
  assert.equal(inferEnvironment(coverScreen, {...innerMetrics, viewportWidth: 867}).mode, 'unknown');
  assert.equal(inferEnvironment(coverScreen, {...innerMetrics, visualViewportHeight: 669}).underToolbar, false);
}
