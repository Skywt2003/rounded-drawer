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
test('unsupported geometry and non-Safari fail closed', () => {
  for (const overrides of [{standalone: true}, {scale: 2}, {portrait: false}, {smallViewportHeight: 730}]) {
    const env = inferEnvironment(screen, {...metrics, ...overrides}, 0);
    assert.equal(env.mode, 'unknown');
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
    assert.equal(canRenderUnderToolbar(topLandscape), true);
    assert.equal(topLandscape.duoMirroredCover, orientation === 'landscape-primary');
  }


  // Switching panels can leave screen.width and screen.height on the outer panel.
  const innerMetrics = {...measured, portrait: false, viewportWidth: 951,
    smallViewportHeight: 537, largeViewportHeight: 620, visualViewportHeight: 537};
  const inner = inferEnvironment(coverScreen, innerMetrics);
  assert.equal(inner.duoMode, 'inner-landscape');
  assert.equal(inner.mode, 'top');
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
  assert.equal(portrait.mode, 'top');
  assert.equal(canRenderUnderToolbar(portrait), true);
  assert.equal(portrait.screenHeight, 951);
  assert.equal(portrait.topInset, 132.015625);
  assert.equal(portrait.toolbarWidth, null);

  const splitMetrics = {...measured, viewportWidth: 385,
    smallViewportHeight: 571, largeViewportHeight: 608.65625, visualViewportHeight: 571};
  const split = inferEnvironment(innerScreen, splitMetrics);
  assert.equal(split.duoMode, 'inner-window');
  assert.equal(split.mode, 'unknown');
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

test('Duo Home Screen web app states replay the measured simulator samples', async () => {
  const { readFile } = await import('node:fs/promises');
  const states = {
    'standalone-cover-portrait': {duoMode: 'cover-portrait', width: 466, height: 678, rail: 84, mirrored: false},
    'standalone-cover-landscape-primary': {duoMode: 'cover-landscape', width: 678, height: 466, rail: 84, mirrored: true},
    'standalone-cover-landscape-secondary': {duoMode: 'cover-landscape', width: 678, height: 466, rail: 84, mirrored: false},
    'standalone-inner-portrait-primary': {duoMode: 'inner-portrait', width: 669, height: 951, rail: 0, mirrored: false},
    'standalone-inner-portrait-secondary': {duoMode: 'inner-portrait', width: 669, height: 951, rail: 0, mirrored: false},
    'standalone-inner-landscape-primary': {duoMode: 'inner-landscape', width: 951, height: 669, rail: 84, mirrored: false},
    'standalone-inner-landscape-secondary': {duoMode: 'inner-landscape', width: 951, height: 669, rail: 84, mirrored: false},
  } as const;
  for (const [state, expected] of Object.entries(states)) {
    const record = JSON.parse(await readFile(new URL(`../evidence/duo-standalone/${state}.json`, import.meta.url), 'utf8'));
    const {sample, screenOriginFromMarkers: origin} = record;
    // The probe's display-mode query still matched browser; navigator.standalone is the signal.
    assert.equal(sample.standalone, true);
    const viewport = {
      userAgent: sample.userAgent, portrait: sample.portrait, orientation: sample.screen.orientation,
      largeViewportHeight: sample.lvh, smallViewportHeight: sample.svh, viewportWidth: sample.inner.width,
      scale: sample.visual.scale, standalone: sample.standalone, shrinkToFit: false,
      visualViewportHeight: sample.visual.height, visualViewportOffsetTop: sample.visual.offsetTop,
    };
    const env = inferEnvironment({width: sample.screen.width, height: sample.screen.height, dpr: sample.dpr}, viewport);
    assert.equal(env.duoMode, expected.duoMode, state);
    assert.equal(env.mode, 'standalone', state);
    assert.equal(canRenderUnderToolbar(env), true, state);
    assert.equal(env.screenWidth, expected.width, state);
    assert.equal(env.screenHeight, expected.height, state);
    assert.equal(env.topInset, origin.y, state);
    assert.equal(env.duoToolbarRail, expected.rail, state);
    assert.equal(env.duoMirroredCover, expected.mirrored, state);
    // The mirrored cover rail is left of the viewport: its page origin is the rail width.
    assert.equal(env.duoMirroredCover ? env.duoToolbarRail : 0, origin.x, state);
    assert.equal(env.toolbarSideInset, null, state);
    assert.equal(env.toolbarWidth, null, state);
    // The surface reaches the physical bottom edge.
    assert.equal(env.screenHeight - (env.topInset ?? NaN), (env.visibleBottom ?? NaN), state);
    // The probe content never overflowed, so shrink-to-fit only matters for the inner rail.
    const fitting = inferEnvironment({width: sample.screen.width, height: sample.screen.height, dpr: sample.dpr}, {...viewport, shrinkToFit: true});
    assert.equal(canRenderUnderToolbar(fitting), expected.duoMode !== 'inner-landscape', state + ' shrink-to-fit');
  }
});

test('Duo web app signatures stay distinct from Safari and fail closed elsewhere', () => {
  const userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1';
  const cover = {width: 466, height: 678, dpr: 3};
  const webApp = {userAgent, portrait: true, scale: 1, standalone: true, viewportWidth: 382,
    smallViewportHeight: 678, largeViewportHeight: 678, visualViewportHeight: 678};
  // Safari's cover signatures are not accepted for a web app, nor the reverse.
  assert.equal(inferEnvironment(cover, {...webApp, smallViewportHeight: 580, largeViewportHeight: 617.65625}).duoMode, null);
  assert.equal(inferEnvironment(cover, {...webApp, standalone: false}).duoMode, null);
  // Unmeasured web app layouts, such as Split View, use the ordinary fallback.
  const split = inferEnvironment(cover, {...webApp, viewportWidth: 385, smallViewportHeight: 669, largeViewportHeight: 669});
  assert.equal(split.duoMode, null);
  assert.equal(canRenderUnderToolbar(split), false);
  // Without a reported orientation the cover rail side is unknown.
  const landscape = inferEnvironment(cover, {...webApp, portrait: false, viewportWidth: 594,
    smallViewportHeight: 466, largeViewportHeight: 466, visualViewportHeight: 466});
  assert.equal(landscape.duoMode, 'cover-landscape');
  assert.equal(canRenderUnderToolbar(landscape), false);
  // A physical Duo web app spans the cover screen; the status rail overlays the page.
  const physical = inferEnvironment(cover, {...webApp, viewportWidth: 466});
  assert.equal(physical.duoMode, 'cover-portrait');
  assert.equal(physical.mode, 'standalone');
  assert.equal(canRenderUnderToolbar(physical), true);
  assert.equal(physical.topInset, 0);
  assert.equal(physical.duoToolbarRail, 0);
  assert.equal(physical.profile?.asymmetric, true);
  // The physical inner landscape web app also spans the panel (screen() keeps
  // reporting the cover size); the rail is a side safe-area inset, not a gap.
  const innerPhysical = inferEnvironment(cover, {...webApp, portrait: false, orientation: 'landscape-primary',
    viewportWidth: 951, smallViewportHeight: 669, largeViewportHeight: 669, visualViewportHeight: 669});
  assert.equal(innerPhysical.duoMode, 'inner-landscape');
  assert.equal(innerPhysical.mode, 'standalone');
  assert.equal(canRenderUnderToolbar(innerPhysical), true);
  assert.deepEqual([innerPhysical.screenWidth, innerPhysical.screenHeight, innerPhysical.topInset, innerPhysical.duoToolbarRail], [951, 669, 0, 0]);
  // Rotating the inner display from portrait leaves svh at the portrait value.
  const inner = {...webApp, portrait: false, orientation: 'landscape-primary' as const, shrinkToFit: false,
    viewportWidth: 867, smallViewportHeight: 587, largeViewportHeight: 669, visualViewportHeight: 669};
  const rotated = inferEnvironment(cover, inner);
  assert.equal(rotated.duoMode, 'inner-landscape');
  assert.equal(canRenderUnderToolbar(rotated), true);
  // The transient sample during the rotation has a short visual viewport.
  assert.equal(inferEnvironment(cover, {...inner, visualViewportHeight: 587}).duoMode, null);
  // iOS 26 Safari predates the Duo.
  assert.equal(inferEnvironment(cover, {...webApp, userAgent: userAgent.replace('27.2', '26.5')}).duoMode, null);
  // Ordinary iPhones still exclude web apps.
  const ordinary = inferEnvironment({width: 402, height: 874, dpr: 3}, {...webApp, viewportWidth: 402,
    smallViewportHeight: 874, largeViewportHeight: 874, visualViewportHeight: 874});
  assert.equal(ordinary.mode, 'unknown');
  assert.equal(canRenderUnderToolbar(ordinary), false);
});
