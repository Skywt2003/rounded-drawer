import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inferIPhone } from '../packages/iphone-geometry/src/iphone-corners.ts';

const detect = (width: number, height: number, dpr = 3, userAgent = 'Mozilla/5.0 (iPhone)') =>
  inferIPhone({ width, height, dpr, userAgent });

test('Air profile and radius', () => {
  const result = detect(420, 912);
  assert.deepEqual(result.models, ['iPhone Air']);
  assert.equal(result.models.length, 1);
  assert.equal(result.radius, 62);
});

test('shared profiles, landscape and different DPR', () => {
  const result = detect(874, 402);
  assert.ok(result.models.includes('iPhone 17 Pro'));
  assert.ok(result.models.length > 1);
  assert.equal(result.radius, 62);
  assert.equal(detect(414, 896, 2).radius, 41.5);
  assert.equal(detect(414, 896, 3).radius, 39);
  assert.equal(detect(390, 844).radius, 47.33);
  assert.equal(detect(393, 852).radius, 55);
  assert.equal(detect(428, 926).radius, 53.33);
});

test('conflicting mini / X radii are explicitly estimated', () => {
  const result = detect(375, 812);
  assert.deepEqual(result.radiusCandidates, [39, 44]);
  assert.equal(result.radius, 44);
});

test('square screens, unknown, asymmetric and non-iPhone', () => {
  assert.equal(detect(375, 667, 2).radius, 0);
  assert.equal(detect(500, 999).radius, null);
  assert.equal(detect(466, 678).radius, null);
  assert.equal(detect(420, 912, 3, 'Android').isIPhone, false);
  assert.deepEqual(detect(420, 912, 3, 'Android').models, []);
  assert.equal(detect(420, 912, 3, 'iPad').radius, null);
});
