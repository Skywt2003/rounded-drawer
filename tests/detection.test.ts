import { inferSafariToolbarMode } from '../packages/iphone-geometry/src/safari-layout.ts';
import samples from '../evidence/all-iphone-26/safari-viewport-samples.json' with { type: 'json' };
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inferEnvironment, isSafari } from '../packages/iphone-geometry/src/detection.ts';
import { canRenderUnderToolbar } from '../packages/rounded-drawer/src/screen-alignment.ts';
const safari = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) Version/26.5 Mobile/15E148 Safari/604.1';
const desktopSafari = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Safari/605.1.15';
const screen = {width: 402, height: 874, dpr: 3};
const metrics = {userAgent: safari, portrait: true, largeViewportHeight: 754, smallViewportHeight: 714, viewportWidth: 402, scale: 1, standalone: false};
test('Compact match enables known corner profile with both required conditions', () => {
  const env = inferEnvironment(screen, metrics);
  assert.equal(canRenderUnderToolbar(env), true);
  assert.equal(env.ios26OrAbove, true);
  assert.equal(env.mode, 'compact');
  assert.equal(env.duoMode, null);
  assert.equal(env.screenWidth, 402);
  assert.equal(env.screenHeight, 874);
  assert.equal(env.landscape, false);
  assert.equal(env.topInset, 62);
  assert.equal(env.toolbarSideInset, 34);
  assert.equal(env.toolbarWidth, env.device.width - 68);
  assert.ok(env.device.models.length > 1);
});
test('screen dimensions preserve the current orientation on ordinary devices', () => {
  const env = inferEnvironment({width: 874, height: 402, dpr: 3}, {...metrics, portrait: false});
  assert.equal(env.screenWidth, 874);
  assert.equal(env.screenHeight, 402);
  assert.equal(env.landscape, true);
  assert.equal(env.device.width, 402);
  assert.equal(env.device.height, 874);
});
test('Drawer screen alignment additionally requires corner data', () => {
  const env = inferEnvironment(screen, metrics);
  assert.equal(canRenderUnderToolbar({ ...env, hasCornerData: false }), false);
  assert.equal(env.topInset, 62);
  assert.equal(env.toolbarWidth, 334);
  assert.equal(canRenderUnderToolbar({ ...env, topInset: null }), false);
});

test('iOS 26 eligibility uses the Safari version instead of its frozen OS token', () => {
  const old = inferEnvironment(screen, {...metrics, userAgent: safari.replace('Version/26.5', 'Version/18.7')});
  assert.equal(old.isSafari, true);
  assert.equal(old.ios26OrAbove, false);
  assert.equal(canRenderUnderToolbar(old), false);
  assert.equal(old.toolbarSideInset, null);
  assert.equal(old.toolbarWidth, null);
  const chrome = inferEnvironment(screen, {...metrics, userAgent: safari.replace('OS 18_7', 'OS 26_0').replace('Version/', 'CriOS/')});
  assert.equal(chrome.ios26OrAbove, true);
  assert.equal(canRenderUnderToolbar(chrome), false);
  assert.equal(chrome.toolbarSideInset, null);
  const future = inferEnvironment(screen, {...metrics, userAgent: safari.replace('Version/26.5', 'Version/27.0')});
  assert.equal(future.ios26OrAbove, true);
});
test('standalone launch is independent of the Safari UA and browser media query', () => {
  const app = inferEnvironment(screen, {...metrics, userAgent: safari.replace('26.5', '27.2'),
    standalone: true, browserMode: true, visualViewportHeight: 812});
  assert.equal(app.isPWA, true);
  assert.equal(app.isSafari, true);
  assert.equal(app.topInset, null);
  assert.equal(canRenderUnderToolbar(app), false);
  assert.equal(inferEnvironment(screen, metrics).isPWA, false);
  const other = inferEnvironment(screen, {...metrics, browserMode: false});
  assert.equal(other.isPWA, false);
  assert.equal(canRenderUnderToolbar(other), false);
});
test('Home Screen apps align to the screen without a Safari toolbar', () => {
  // iPhone 18 Pro simulator, iOS 27.2, Add to Home Screen with Open as Web App.
  const pwa = {...metrics, userAgent: safari.replace('26.5', '27.2'), standalone: true, viewportHeight: 812, smallViewportHeight: 874, largeViewportHeight: 874};
  for (const browserMode of [true, false]) {
    const env = inferEnvironment(screen, {...pwa, browserMode, visualViewportHeight: 812}, 0);
    assert.equal(env.isPWA, true);
    assert.equal(env.mode, 'not-applicable');
    assert.equal(env.topInset, 62);
    assert.equal(env.toolbarWidth, null);
    assert.equal(env.toolbarSideInset, null);
    assert.equal(env.compactExpandedBottom, null);
    assert.equal(canRenderUnderToolbar(env), true);
  }
  // The same simulator also reports 100svh = innerHeight and 100lvh = screen.height.
  const splitHeights = {...pwa, smallViewportHeight: 812};
  const app = inferEnvironment(screen, splitHeights);
  assert.equal(app.topInset, 62);
  assert.equal(canRenderUnderToolbar(app), true);
  const keyboard = inferEnvironment(screen, {...splitHeights, visualViewportHeight: 450});
  assert.equal(keyboard.topInset, 62);
  assert.equal(keyboard.visibleBottom, 450);
  for (const top of [0, 44, 50]) {
    const env = inferEnvironment({width: 375, height: 812, dpr: 3}, {...pwa,
      viewportWidth: 375, viewportHeight: 812 - top, smallViewportHeight: 812 - top, largeViewportHeight: 812 - top});
    assert.equal(env.topInset, top);
  }
  for (const invalid of [{viewportHeight: undefined}, {viewportHeight: 700}, {scale: 2}, {portrait: false}, {viewportWidth: 390},
    {smallViewportHeight: 714}, {smallViewportHeight: 700, largeViewportHeight: 700},
    {smallViewportHeight: 812, largeViewportHeight: 873}, {smallViewportHeight: 800, viewportHeight: 800},
    {userAgent: safari.replace('26.5', '18.7')}, {userAgent: safari.replace('Version/', 'CriOS/')}]) {
    const env = inferEnvironment(screen, {...pwa, ...invalid});
    assert.equal(env.isPWA, true);
    assert.equal(env.topInset, null);
    assert.equal(canRenderUnderToolbar(env), false);
  }
});
test('unsupported geometry and non-Safari fail closed', () => {
  for (const overrides of [{standalone: true}, {scale: 2}, {portrait: false}, {smallViewportHeight: 730}]) {
    const env = inferEnvironment(screen, {...metrics, ...overrides}, 0);
    assert.equal(env.mode, 'standalone' in overrides ? 'not-applicable' : 'unknown');
    assert.equal(canRenderUnderToolbar(env), false);
    assert.equal(env.topInset, null);
    assert.equal(env.toolbarSideInset, null);
  }
  const other = inferEnvironment(screen, {...metrics, userAgent: safari.replace('Version/', 'CriOS/')});
  assert.equal(other.isSafari, false);
  assert.equal(other.mode, 'not-applicable');
  assert.equal(canRenderUnderToolbar(other), false);
  assert.equal(other.toolbarSideInset, null);
  const unmatched = inferEnvironment({...screen, width: 401}, metrics);
  assert.equal(canRenderUnderToolbar(unmatched), false);
  assert.equal(unmatched.toolbarSideInset, null);
  assert.equal(unmatched.profile, null);
  assert.equal(unmatched.hasCornerData, false);
});
test('desktop Safari is Safari, but not a known toolbar geometry', () => {
  assert.equal(isSafari(desktopSafari), true);
  const desktop = {...metrics, userAgent: desktopSafari, maxTouchPoints: 5};
  for (const [display, overrides] of [
    [screen, {maxTouchPoints: 0}],
    [screen, {scale: 1.2}],
    [screen, {standalone: true}],
    [screen, {smallViewportHeight: 730}],
    [screen, {userAgent: desktopSafari.replace('26.5', '18.7')}],
    [screen, {userAgent: desktopSafari.replace('Version/26.5', 'Chrome/140.0')}],
    [{width: 820, height: 1180, dpr: 2}, {}],
  ] as const) {
    const env = inferEnvironment(display, {...desktop, ...overrides});
    assert.equal(env.device.isIPhone, false);
    assert.equal(canRenderUnderToolbar(env), false);
  }
});

test('classifies all captured viewport states and enables all three recognized modes', async () => {
  const { readFile } = await import('node:fs/promises');
  assert.equal(samples.length, 279);
  const offsets = (await readFile(new URL('../evidence/all-iphone-26/safari-screen-offsets.csv', import.meta.url), 'utf8')).trim().split(/\r?\n/).slice(1).map(line => line.split(','));
  const widths = (await readFile(new URL('../evidence/all-iphone-26/safari-toolbar-widths.csv', import.meta.url), 'utf8')).trim().split(/\r?\n/).slice(1).map(line => line.split(','));
  assert.equal(widths.length, 93);
  for (const { groundTruth, model, state, sample } of samples) {
    const display = { width: sample.screen.width, height: sample.screen.height, dpr: sample.dpr };
    const viewport = {
      userAgent: sample.userAgent, portrait: sample.portrait,
      largeViewportHeight: sample.lvh, smallViewportHeight: sample.svh,
      viewportWidth: sample.inner.width, scale: sample.visual.scale,
      standalone: sample.standalone, visualViewportHeight: sample.visual.height,
      visualViewportOffsetTop: sample.visual.offsetTop,
    };
    const env = inferEnvironment(display, viewport);
    const desktop = inferEnvironment(display, {...viewport, userAgent: desktopSafari, maxTouchPoints: 5});
    assert.deepEqual(desktop, env, `${model} ${state} desktop-mode replay`);
    const expected = groundTruth.toLowerCase();
    assert.equal(env.mode, expected, `${model} ${state} ${expected}`);
    assert.equal(canRenderUnderToolbar(env), true, `${model} ${state} eligibility`);
    const matchingOffset = offsets.find(row => row[0] === model && row[2] === expected && row[3] === state);
    assert.ok(matchingOffset, `${model} ${state} offset sample`);
    assert.ok(env.topInset !== null);
    assert.ok(Math.abs(env.topInset - Number(matchingOffset[12])) <= 1, `${model} ${state} ${expected} origin: ${env.topInset} != ${matchingOffset[12]}`);
    assert.equal(env.visibleBottom, sample.visual.height + sample.visual.offsetTop);
    const measuredWidth = widths.find(row => row[0] === model && row[4] === expected);
    assert.ok(measuredWidth, `${model} ${expected} toolbar width sample`);
    assert.ok(env.toolbarSideInset !== null);
    const edges = expected === 'bottom' ? measuredWidth.slice(12, 14) : measuredWidth.slice(7, 9);
    assert.ok(edges.length === 2 && edges.every(Boolean), `${model} ${expected} measured edges`);
    const expectedWidth = Number(measuredWidth[1]) - Number(edges[0]) - Number(edges[1]);
    assert.ok(env.toolbarWidth !== null && Math.abs(env.toolbarWidth - expectedWidth) <= 1,
      `${model} ${expected} toolbar width: ${env.toolbarWidth} != ${expectedWidth}`);
    for (const edge of edges) {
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
  const desktopCover = inferEnvironment(coverScreen, {...measured,
    userAgent: desktopSafari.replace('26.5', '27.2'), maxTouchPoints: 5});
  assert.deepEqual(desktopCover, cover);
  assert.equal(cover.duoMode, 'cover-portrait');
  // The iOS Simulator reports the cover's large viewport 3px shorter.
  assert.equal(inferEnvironment(coverScreen, {...measured, largeViewportHeight: 614.65625}).duoMode, 'cover-portrait');
  assert.equal(canRenderUnderToolbar(cover), true);
  assert.equal(cover.screenWidth, 466);
  assert.equal(cover.duoToolbarRail, 84);
  assert.equal(cover.topInset, 0);
  assert.equal(cover.mode, 'bottom');
  assert.equal(cover.toolbarSideInset, 24);
  assert.equal(cover.toolbarWidth, 334);

  const topMetrics = {...measured, smallViewportHeight: 590,
    largeViewportHeight: 678, visualViewportHeight: 590};
  const topCover = inferEnvironment(coverScreen, topMetrics);
  assert.equal(topCover.mode, 'top');
  assert.equal(topCover.duoMode, 'cover-portrait');
  assert.equal(canRenderUnderToolbar(topCover), true);
  assert.equal(topCover.topInset, 88);
  assert.equal(topCover.duoToolbarRail, 84);
  assert.equal(topCover.toolbarWidth, null);
  assert.equal(inferEnvironment(coverScreen, {...topMetrics,
    visualViewportHeight: 616, visualViewportOffsetTop: 0}).topInset, 62);


  const coverLandscape = {...measured, portrait: false, viewportWidth: 594,
    smallViewportHeight: 368, largeViewportHeight: 405.65625, visualViewportHeight: 368};
  const railRight = inferEnvironment(coverScreen, {...coverLandscape, orientation: 'landscape-secondary'});
  const railLeft = inferEnvironment(coverScreen, {...coverLandscape, orientation: 'landscape-primary'});
  assert.equal(railRight.duoMode, 'cover-landscape');
  assert.equal(railRight.mode, 'bottom');
  assert.equal(railRight.screenWidth, 678);
  assert.equal(railRight.screenHeight, 466);
  assert.equal(railRight.duoToolbarRail, 84);
  assert.equal(railRight.duoMirroredCover, false);
  assert.equal(railLeft.duoMirroredCover, true);
  for (const cover of [railLeft, railRight]) {
    assert.equal(canRenderUnderToolbar(cover), false);
    assert.equal(cover.toolbarSideInset, 172);
    assert.equal(cover.toolbarWidth, 334);
  }
  assert.ok(railRight.profile && railLeft.profile && cover.profile);
  assert.deepEqual(railRight.profile.left, cover.profile.right);
  assert.deepEqual(railLeft.profile.right, cover.profile.left);
  assert.equal(canRenderUnderToolbar(inferEnvironment(coverScreen, coverLandscape)), false);

  for (const orientation of ['landscape-primary', 'landscape-secondary'] as const) {
    const topLandscape = inferEnvironment(coverScreen, {...coverLandscape, orientation,
      smallViewportHeight: 378, largeViewportHeight: 466, visualViewportHeight: 378});
    assert.equal(topLandscape.mode, 'top');
    assert.equal(topLandscape.topInset, 88);
    assert.equal(topLandscape.toolbarWidth, null);
    assert.equal(canRenderUnderToolbar(topLandscape), false);
    assert.equal(topLandscape.duoMirroredCover, orientation === 'landscape-primary');
  }


  // Switching panels can leave screen.width and screen.height on the outer panel.
  const innerMetrics = {...measured, portrait: false, viewportWidth: 951,
    smallViewportHeight: 537, largeViewportHeight: 620, visualViewportHeight: 537};
  const inner = inferEnvironment(coverScreen, innerMetrics);
  assert.equal(inner.duoMode, 'inner-landscape');
  assert.equal(inner.mode, 'separate');
  assert.equal(canRenderUnderToolbar(inner), true);
  assert.equal(inner.topInset, 132);
  assert.equal(inner.duoToolbarRail, 0);
  assert.equal(inner.toolbarWidth, null);
  assert.equal(inner.screenHeight, 669);
  assert.equal(inner.profile?.id, 'iPhone Duo (inner screen)');
  assert.equal(inferEnvironment(innerScreen, {...innerMetrics, visualViewportHeight: 620}).topInset, 49);

  const portrait = inferEnvironment(coverScreen, {...measured, viewportWidth: 669,
    smallViewportHeight: 818.984375, largeViewportHeight: 902, visualViewportHeight: 818.984375});
  assert.equal(portrait.duoMode, 'inner-portrait');
  assert.equal(portrait.mode, 'separate');
  assert.equal(canRenderUnderToolbar(portrait), true);
  assert.equal(portrait.screenHeight, 951);
  assert.equal(portrait.topInset, 132.015625);
  assert.equal(portrait.toolbarWidth, null);

  const splitMetrics = {...measured, viewportWidth: 385,
    smallViewportHeight: 571, largeViewportHeight: 608.65625, visualViewportHeight: 571};
  const split = inferEnvironment(innerScreen, splitMetrics);
  assert.equal(split.duoMode, 'split-view');
  assert.equal(split.mode, 'bottom');
  assert.equal(split.screenWidth, 951);
  assert.equal(split.screenHeight, 669);
  assert.equal(split.topInset, 0);
  assert.equal(split.duoToolbarRail, 0);
  assert.equal(split.toolbarSideInset, 24);
  assert.equal(split.toolbarWidth, 337);
  assert.ok(split.profile);
  assert.deepEqual(split.profile.left, [42, 21.08, 8.79, 6.31]);
  assert.deepEqual(split.profile.right, split.profile.left);
  assert.equal(canRenderUnderToolbar(split), true);
  assert.equal(canRenderUnderToolbar(inferEnvironment(coverScreen, {...splitMetrics, visualViewportHeight: 608.65625})), true);
  assert.equal(canRenderUnderToolbar(inferEnvironment(innerScreen, {...splitMetrics, visualViewportHeight: 390})), false);
  assert.equal(canRenderUnderToolbar(inferEnvironment(innerScreen, {...splitMetrics, visualViewportOffsetTop: 8})), false);
  assert.equal(inferEnvironment(innerScreen, splitMetrics, 12).topInset, 0);
  assert.equal(canRenderUnderToolbar(inferEnvironment(coverScreen, {...measured, scale: 1.2})), false);
  assert.equal(inferEnvironment(coverScreen, {...innerMetrics, viewportWidth: 867}).mode, 'unknown');
  assert.equal(canRenderUnderToolbar(inferEnvironment(coverScreen, {...innerMetrics, visualViewportHeight: 669})), false);
}

test('Dynamic Type levels follow the iOS text size slider including accessibility sizes', () => {
  const sizes = [14, 15, 16, 17, 19, 21, 23, 28, 33, 40, 47, 53];
  for (const [index, dynamicTypeBodySize] of sizes.entries()) {
    assert.equal(inferEnvironment(screen, {...metrics, dynamicTypeBodySize}).systemFontSizeLevel, index + 1);
  }
  for (const dynamicTypeBodySize of [undefined, NaN, 18, 16.9]) {
    assert.equal(inferEnvironment(screen, {...metrics, dynamicTypeBodySize}).systemFontSizeLevel, null);
  }
  assert.equal(inferEnvironment(screen, {...metrics, userAgent: desktopSafari, dynamicTypeBodySize: 17}).systemFontSizeLevel, null);
});

test('Duo Safari 27.3 separates the visible tab layout from panel geometry', () => {
  const userAgent = safari.replace('26.5', '27.3');
  // Safari can retain the cover screen dimensions after unfolding.
  const stale = {width: 466, height: 678, dpr: 3};
  for (const [state, layout, width, small, large, top] of [
    ['inner-portrait', 'separate', 669, 819, 902, 132],
    ['inner-portrait', 'vertical', 585, 867, 902, 84],
    ['inner-portrait', 'single', 669, 867, 902, 84],
    ['inner-landscape', 'separate', 951, 537, 620, 132],
    ['inner-landscape', 'vertical', 867, 585, 620, 84],
    ['inner-landscape', 'vertical-expanded', 631, 585, 620, 84],
    ['inner-landscape', 'single', 951, 585, 620, 84],
    ['split-view', 'top', 385, 581, 669, 88],
    ['split-view', 'bottom', 385, 571, 608.65625, 0],
  ] as const) {
    const sample = {userAgent, portrait: width < small, scale: 1, viewportWidth: width,
      smallViewportHeight: small, largeViewportHeight: large, visualViewportHeight: small};
    const env = inferEnvironment(stale, sample);
    assert.equal(env.duoMode, state);
    assert.equal(env.mode, layout);
    assert.equal(inferSafariToolbarMode(env.device, sample), layout);
    assert.equal(env.topInset, top);
    assert.equal(env.duoToolbarRail, layout === 'vertical-expanded' ? 320 : layout === 'vertical' ? 84 : 0);
    assert.equal(env.duoMirroredCover, false);
    assert.equal(env.toolbarWidth, layout === 'bottom' ? 337 : null);
    assert.equal(canRenderUnderToolbar(env), true);
    const collapsed = inferEnvironment(stale, {...sample, visualViewportHeight: layout === 'top' ? 607 : large});
    assert.equal(collapsed.mode, layout);
    assert.equal(collapsed.topInset, state === 'split-view' ? (layout === 'top' ? 62 : 0) : 49);
    assert.equal(canRenderUnderToolbar(inferEnvironment(stale, {...sample, visualViewportHeight: 350})), false);
    const invalidWidth = layout === 'vertical-expanded' ? 550 : width - 5;
    for (const changes of [{scale: 1.2}, {viewportWidth: invalidWidth}, {largeViewportHeight: large + 5},
      {smallViewportHeight: small + 5}, {standalone: true}, {browserMode: false}]) {
      const fallback = inferEnvironment(stale, {...sample, ...changes});
      assert.equal(fallback.duoMode, null);
      assert.equal(fallback.mode, 'standalone' in changes ? 'not-applicable' : 'unknown');
      assert.equal(canRenderUnderToolbar(fallback), false);
    }
  }
});

test('Duo landscape tracks the docked sidebar across its measured resize range', () => {
  const sample = {userAgent: safari.replace('26.5', '27.3'), scale: 1,
    smallViewportHeight: 585, largeViewportHeight: 620, visualViewportHeight: 585};
  for (const screen of [{width: 951, height: 669, dpr: 3}, {width: 466, height: 678, dpr: 3}]) {
    for (let rail = 220; rail <= 400; rail++) {
      const viewportWidth = 951 - rail;
      const env = inferEnvironment(screen, {...sample, viewportWidth, portrait: viewportWidth < 585});
      assert.equal(env.duoMode, 'inner-landscape');
      assert.equal(env.mode, 'vertical-expanded');
      assert.equal(env.duoToolbarRail, rail);
      assert.equal(env.landscape, true);
      assert.equal(env.topInset, 84);
      assert.equal(canRenderUnderToolbar(env), true);
    }
    for (const viewportWidth of [550, 732]) {
      const env = inferEnvironment(screen, {...sample, viewportWidth, portrait: false});
      assert.equal(env.duoMode, null);
      assert.equal(canRenderUnderToolbar(env), false);
    }
  }
});

test('Duo standalone cover uses the full panel even when browser mode matches', () => {
  const cover = {width: 466, height: 678, dpr: 3};
  const sample = {...metrics, userAgent: safari.replace('26.5', '27.3'), standalone: true,
    viewportWidth: 466, viewportHeight: 678, smallViewportHeight: 678, largeViewportHeight: 678};
  for (const browserMode of [true, false]) {
    for (const visualViewportHeight of [678, 0, undefined, 360]) {
      const env = inferEnvironment(cover, {...sample, browserMode, visualViewportHeight}, 20);
      assert.equal(env.duoMode, 'cover-full-width');
      assert.equal(env.mode, 'not-applicable');
      assert.equal(env.isPWA, true);
      assert.equal(env.topInset, 0);
      assert.equal(env.visibleBottom, visualViewportHeight || 678);
      assert.equal(env.duoToolbarRail, 0);
      assert.equal(env.toolbarWidth, null);
      assert.equal(canRenderUnderToolbar(env), true);
    }
  }
  for (const changes of [{standalone: false}, {scale: 1.2}, {viewportWidth: 382},
    {viewportHeight: 580}, {smallViewportHeight: 580}, {largeViewportHeight: 618},
    {userAgent: safari}, {userAgent: 'Android'}]) {
    const env = inferEnvironment(cover, {...sample, ...changes});
    assert.equal(env.duoMode, null);
    assert.equal(canRenderUnderToolbar(env), false);
  }
  const rotated = {...sample, portrait: false, viewportWidth: 678, viewportHeight: 466,
    smallViewportHeight: 466, largeViewportHeight: 466, visualViewportHeight: 466};
  assert.equal(canRenderUnderToolbar(inferEnvironment(cover, rotated)), false);
  for (const orientation of ['landscape-primary', 'landscape-secondary'] as const) {
    const env = inferEnvironment({width: 669, height: 951, dpr: 3}, {...rotated, orientation});
    assert.equal(env.duoMode, 'cover-full-width');
    assert.deepEqual([env.screenWidth, env.screenHeight], [678, 466]);
    assert.equal(env.duoMirroredCover, orientation === 'landscape-primary');
    assert.equal(env.duoToolbarRail, 0);
    assert.equal(canRenderUnderToolbar(env), false);
  }
});
