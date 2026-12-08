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
  assert.ok(env.device.models.length > 1);
});
test('iOS 26 eligibility uses the Safari version instead of its frozen OS token', () => {
  const old = inferEnvironment(screen, {...metrics, userAgent: safari.replace('Version/26.5', 'Version/18.7')});
  assert.equal(old.safari, true);
  assert.equal(old.ios26OrAbove, false);
  assert.equal(old.underToolbar, false);
  const chrome = inferEnvironment(screen, {...metrics, userAgent: safari.replace('OS 18_7', 'OS 26_0').replace('Version/', 'CriOS/')});
  assert.equal(chrome.ios26OrAbove, true);
  assert.equal(chrome.underToolbar, false);
  const future = inferEnvironment(screen, {...metrics, userAgent: safari.replace('Version/26.5', 'Version/27.0')});
  assert.equal(future.ios26OrAbove, true);
});
test('unsupported geometry and non-Safari fail closed', () => {
  for (const overrides of [{standalone: true}, {scale: 2}, {portrait: false}, {smallViewportHeight: 730}]) {
    const env = inferEnvironment(screen, {...metrics, ...overrides}, 0);
    assert.equal(env.mode, 'unknown');
    assert.equal(env.underToolbar, false);
    assert.equal(env.topInset, null);
  }
  const other = inferEnvironment(screen, {...metrics, userAgent: safari.replace('Version/', 'CriOS/')});
  assert.equal(other.safari, false);
  assert.equal(other.mode, 'not-applicable');
  assert.equal(other.underToolbar, false);
  assert.equal(inferEnvironment({...screen, width: 401}, metrics).underToolbar, false);
});
test('desktop Safari is Safari, but not a known toolbar geometry', () => {
  assert.equal(isSafari('Mozilla/5.0 (Macintosh) Version/26.5 Safari/605.1.15'), true);
  assert.equal(inferEnvironment(screen, {...metrics, userAgent: 'Mozilla/5.0 (Macintosh) Version/26.5 Safari/605.1.15'}).mode, 'unknown');
});

test('classifies all captured viewport states and enables all three recognized modes', async () => {
  const { readFile } = await import('node:fs/promises');
  assert.equal(samples.length, 279);
  const offsets = (await readFile(new URL('../evidence/all-iphone-26/safari-screen-offsets.csv', import.meta.url), 'utf8')).trim().split(/\r?\n/).slice(1).map(line => line.split(','));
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
  }
});
