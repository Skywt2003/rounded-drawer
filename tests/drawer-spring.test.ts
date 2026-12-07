import test from 'node:test';
import assert from 'node:assert/strict';
import { springDuration, springEasing, springProgress } from '../src/lib/drawer-spring.ts';

test('sampled CSS easing starts at rest and reaches the target monotonically', () => {
  const samples = springEasing.slice('linear('.length, -1).split(',').map(Number);
  assert.equal(samples.length, 85);
  assert.equal(samples[0], 0);
  assert.equal(samples.at(-1), 1);
  for (let i = 1; i < samples.length; i++) {
    assert.ok(samples[i] >= samples[i - 1]);
  }
  for (let i = 0; i < samples.length - 1; i++) {
    const expected = springProgress(springDuration * (i + 0.5) / (samples.length - 1));
    const actual = (samples[i] + samples[i + 1]) / 2;
    assert.ok(Math.abs(actual - expected) * 464 < 1.5);
  }
});
