// Unit-mass, zero-initial-velocity spring fitted to the native medium sheet.
// The two roots correspond to stiffness 400 and damping 42.
export const springDuration = 700;
const r1 = -21 + Math.sqrt(41);
const r2 = -21 - Math.sqrt(41);

export function springProgress(ms: number) {
  const t = ms / 1000;
  return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
}

// The CSS transition samples the same curve in both directions.
export const springEasing = 'linear(' + Array.from({ length: 85 }, (_, i) =>
  i === 84 ? '1' : springProgress(springDuration * i / 84).toFixed(7),
).join(',') + ')';
