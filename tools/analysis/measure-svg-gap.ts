import { readFileSync } from 'node:fs';
import { screenCornerProfiles } from '../../packages/iphone-geometry/src/screen-corner-profiles.ts';
import { insetScreenCorner } from '../../packages/rounded-drawer/src/drawer-geometry.ts';

type Point = [number, number];
type Cubic = ReturnType<typeof insetScreenCorner>['segments'][number];
const data = new Map<string, [y: number, left: number, right: number][]>();
const csv = readFileSync(new URL('../../evidence/screen-corner-samples.csv', import.meta.url), 'utf8');
for (const line of csv.trim().split('\n').slice(1)) {
  const [name, , , density, row, left, right] = line.split(',');
  const rows = data.get(name) ?? [];
  rows.push([(Number(row) + 0.5) / Number(density), Number(left), Number(right)]);
  data.set(name, rows);
}

function segmentDistance([x, y]: Point, [ax, ay]: Point, [bx, by]: Point) {
  const dx = bx - ax, dy = by - ay;
  const ux = x - ax, uy = y - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.min(1, Math.max(0, (dx * ux + dy * uy) / lengthSquared));
  return Math.hypot(ux - t * dx, uy - t * dy);
}

function sample(curve: Cubic, t: number): Point {
  const u = 1 - t;
  const at = (i: 0 | 1) => u*u*u*curve[0][i] + 3*u*u*t*curve[1][i] + 3*u*t*t*curve[2][i] + t*t*t*curve[3][i] + 8;
  return [at(0), at(1)];
}

for (const profile of Object.values(screenCornerProfiles)) {
  const rows = data.get(profile.id);
  if (!rows) throw new Error('Missing corner samples for ' + profile.id);
  const ranges = [profile.left, profile.right].map((side, k) => {
    const curve = insetScreenCorner(side);
    const edge: Point[] = rows.map(row => [row[k + 1], row[0]]);
    // Use the measured half for y >= x and reflect it across the diagonal.
    const swapped = edge.map(([x, y]): Point => [y, x]).reverse();
    const path = [...edge.filter(([x, y]) => y >= x), ...swapped.filter(([x, y]) => y < x)]
      .sort((a, b) => b[1] - a[1]);
    path.push([100, 0]);
    const points: Point[] = curve.segments.length
      ? curve.segments.flatMap(segment => [0, 0.25, 0.5, 0.75, 1].map(t => sample(segment, t)))
      : [[8, 8]];
    const gaps = points.map(point => {
      let min = Infinity;
      for (let i = 1; i < path.length; i++) {
        min = Math.min(min, segmentDistance(point, path[i - 1], path[i]));
      }
      return min;
    });
    return Math.min(...gaps).toFixed(3) + '..' + Math.max(...gaps).toFixed(3);
  });
  console.log(profile.id, ...ranges);
}
