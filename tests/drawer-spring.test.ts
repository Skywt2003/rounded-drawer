import test from 'node:test';
import assert from 'node:assert/strict';
import { spring } from 'motion';
import { drawerSpring, releaseVelocity } from '../packages/rounded-drawer/src/drawer-spring.ts';

test('Motion spring reproduces the fitted native zero-velocity response', () => {
  const generator = spring({ ...drawerSpring, keyframes: [0, 464], velocity: 0 });
  const r1 = -21 + Math.sqrt(41);
  const r2 = -21 - Math.sqrt(41);
  for (let ms = 0; ms <= 700; ms += 10) {
    const t = ms / 1000;
    const expected = 464 * (1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1));
    assert.ok(Math.abs(generator.next(ms).value - expected) < 0.5);
  }
  assert.equal(generator.next(700).value, 464);
});

test('spring inherits release velocity even when it points away from the target', () => {
  const generator = spring({ ...drawerSpring, keyframes: [40, 0], velocity: 400 });
  assert.equal(generator.next(0).value, 40);
  assert.ok(generator.next(8).value > 40);
  assert.equal(generator.next(700).value, 0);
});

test('release velocity follows the most recent direction and expires after a pause', () => {
  const samples = [{ time: 0, y: 0 }, { time: 20, y: 20 }, { time: 40, y: 10 }];
  assert.equal(releaseVelocity(samples, 45), -500);
  assert.equal(releaseVelocity(samples, 121), 0);
  assert.equal(releaseVelocity([{ time: 20, y: 20 }], 25), 0);
});
