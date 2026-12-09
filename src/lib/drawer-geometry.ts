// Device-specific cubic screen silhouette fits in logical points.
// Generated from representative CoreSimulator framebuffer-mask edge
// measurements, rather than a shared circle or a generic squircle.
// See tools/native/measure-screen-corners.swift and tools/analysis/fit-screen-corners.py.
import type { InferredIPhone } from './iphone-corners.ts';
import { screenCornerProfiles, type CornerCurve, type ScreenCornerProfile } from './screen-corner-profiles.ts';

type SafariLayout = 'compact' | 'bottom' | 'top';
export type SafariToolbarMode = SafariLayout | 'unknown';

export interface SafariViewportMetrics {
  userAgent: string;
  portrait: boolean;
  orientation?: OrientationType;
  smallViewportHeight?: number;
  largeViewportHeight?: number;
  viewportWidth?: number;
  scale?: number;
  standalone?: boolean;
  visualViewportHeight?: number;
  visualViewportOffsetTop?: number;
}

type DrawerCornerProfile = ScreenCornerProfile & {
  status: 'square' | 'estimated' | 'simulator-profile' | 'fallback';
};
type Point = [number, number];
type Cubic = [Point, Point, Point, Point];
type CornerShape = { extent: number; segments: Cubic[] };

const square: CornerCurve = [0, 0, 0, 0];

// Measured portrait Compact origins across 31 iPhone simulators on iOS 26.5.
// See evidence/all-iphone-26/safari-screen-offsets.csv.
const compactTopInsets: Record<string, number | undefined> = {
  '375:667:2': 20, // SE (2nd/3rd generation)
  '375:812:3': 50, // 12 mini / 13 mini; 11 Pro shares this screen size
  '390:844:3': 47, // 12 / 13, 14, 16e / 17e
  '393:852:3': 59, // 14 Pro, 15 / 15 Pro, 16
  '402:874:3': 62, // 16 Pro, 17 / 17 Pro
  '414:896:2': 48, // 11
  '414:896:3': 44, // 11 Pro Max
  '420:912:3': 68, // Air
  '428:926:3': 47, // 12 / 13 Pro Max, 14 Plus
  '430:932:3': 59, // 14 Pro Max, 15 Plus / Pro Max, 16 Plus
  '440:956:3': 62, // 16 / 17 Pro Max
};

export function getMobileSafariMajorVersion(userAgent: string) {
  // The iPhone OS token is frozen on iOS 26+. Read Safari's version instead.
  return Number(/\bVersion\/(\d+)[\d.]* Mobile\/\S+ Safari\//.exec(userAgent)?.[1]);
}

export function getSafariTopInset(device: InferredIPhone, { userAgent, portrait, largeViewportHeight = NaN }: SafariViewportMetrics) {
  const safariVersion = getMobileSafariMajorVersion(userAgent);
  if (!device.isIPhone || !portrait || !(safariVersion >= 26)) return null;

  const key = [device.width, device.height, device.dpr].join(':');
  // With 58px below the large viewport in measured Compact samples, the
  // 11 Pro's 44px top inset gives 710px, versus 704px on the mini. Keep the
  // calibrated mini offset when the layout gives no clear 11 Pro match.
  if (key === '375:812:3' && Math.abs(largeViewportHeight - 710) <= 2) return 44;
  return compactTopInsets[key] ?? null;
}

// In Top mode the document origin moves with the upper bar. The measured
// endpoints differ by 16px; intermediate positions are an approximation.
export function getSafariDocumentTopInset(device: InferredIPhone, metrics: SafariViewportMetrics, mode: SafariToolbarMode) {
  const origin = getSafariTopInset(device, metrics);
  if (origin === null || mode !== 'top') return origin;
  const small = metrics.smallViewportHeight ?? NaN;
  const topOrigin = device.width === 375 && device.height === 812 && device.dpr === 3
    ? (Math.abs(small - (device.height - 44 - 152)) <= 2 ? 44 : 50)
    : origin;
  const expanded = device.height - topOrigin - 152;
  const visible = metrics.visualViewportHeight ?? expanded;
  const progress = Math.max(0, Math.min(1, (visible - expanded) / 108));
  return topOrigin + 60 - 16 * progress;
}

// Bottom uses a taller expanded toolbar on Dynamic Island models and Air.
// The other measured device groups use a 94px small-to-large viewport delta.
const tallBottomToolbar = new Set(['393:852:3', '402:874:3', '420:912:3', '430:932:3', '440:956:3']);

/** Physical-screen side inset of the entire expanded toolbar, in CSS px.
 * Pixel measurements of all 31 iOS 26.5 simulator models agree with these
 * three layout rules, including the same two Bottom groups as the height
 * classifier. See evidence/all-iphone-26/safari-toolbar-widths.csv.
 * Keep the expanded width even when the toolbar collapses.
 */
export function getSafariToolbarSideInset(device: InferredIPhone, mode: SafariLayout) {
  if (mode === 'compact') return 34;
  if (mode === 'top') return 28;
  const key = [device.width, device.height, device.dpr].join(':');
  return tallBottomToolbar.has(key) ? 14 : 8;
}

/** Infer the three measured portrait Safari layouts using both viewport bounds.
 * Unknown remains the fallback outside the measured geometry signatures.
 */
export function inferSafariToolbarMode(device: InferredIPhone, metrics: SafariViewportMetrics): SafariToolbarMode {
  const { smallViewportHeight = NaN, largeViewportHeight = NaN, viewportWidth = NaN, scale, standalone } = metrics;
  const topInset = getSafariTopInset(device, metrics);
  if (topInset === null || standalone || scale !== 1 ||
      !Number.isFinite(viewportWidth) || Math.abs(viewportWidth - device.width) > 1 ||
      !Number.isFinite(smallViewportHeight) || !Number.isFinite(largeViewportHeight) ||
      smallViewportHeight <= 0) return 'unknown';

  const key = [device.width, device.height, device.dpr].join(':');
  const origins = key === '375:812:3' ? [44, 50] : [topInset];
  const bottomDelta = tallBottomToolbar.has(key) ? 100 : 94;
  const near = (a: number, b: number) => Math.abs(a - b) <= 2;
  const matches = new Set<SafariLayout>();
  for (const origin of origins) {
    const bottomLarge = device.height - origin - 58;
    if (near(largeViewportHeight, bottomLarge)) {
      if (near(smallViewportHeight, bottomLarge - 40)) matches.add('compact');
      if (near(smallViewportHeight, bottomLarge - bottomDelta)) matches.add('bottom');
    }
    // Top's large viewport spans the screen; its small viewport excludes the
    // additional 60px upper bar and the 92px lower toolbar.
    if (near(largeViewportHeight, device.height) &&
        near(smallViewportHeight, device.height - origin - 152)) matches.add('top');
  }
  return matches.size === 1 ? [...matches][0] : 'unknown';
}

function keyFor(device: InferredIPhone) {
  return [device.width, device.height, device.dpr, device.radius ?? 'asymmetric'].join(':');
}

export function getDrawerCornerProfile(device: InferredIPhone): DrawerCornerProfile {
  if (device.radius === 0) return { id: 'square', left: square, right: square, status: 'square' };
  const key = keyFor(device);
  const profiles: Record<string, ScreenCornerProfile | undefined> = screenCornerProfiles;
  const measured = device.isIPhone ? profiles[key] : undefined;
  if (measured) return { ...measured, status: device.radiusStatus === 'estimated' ? 'estimated' : 'simulator-profile' };
  return { ...screenCornerProfiles['420:912:3:62'], id: 'fallback-air', status: 'fallback' };
}

function axes(calculate: (axis: 0 | 1) => number): Point {
  return [calculate(0), calculate(1)];
}

function bezier(P: Cubic, t: number): Point {
  const u = 1 - t;
  return axes(axis => u*u*u*P[0][axis] + 3*u*u*t*P[1][axis] + 3*u*t*t*P[2][axis] + t*t*t*P[3][axis]);
}

function tangent(P: Cubic, t: number): Point {
  const u = 1 - t;
  return axes(axis => 3*u*u*(P[1][axis]-P[0][axis]) + 6*u*t*(P[2][axis]-P[1][axis]) + 3*t*t*(P[3][axis]-P[2][axis]));
}

function acceleration(P: Cubic, t: number): Point {
  return axes(axis => 6*(1-t)*(P[2][axis]-2*P[1][axis]+P[0][axis]) + 6*t*(P[3][axis]-2*P[2][axis]+P[1][axis]));
}

// Inward parallel curve of a cubic. Coordinates are measured from the
// physical corner, then translated to the inset drawer's own origin.
// The transverse normal is (-dy, dx), pointing toward the display interior.
function insetSample(P: Cubic, t: number, inset: number) {
  const p = bezier(P, t), v = tangent(P, t), a = acceleration(P, t);
  const length = Math.hypot(...v);
  const n = [-v[1]/length, v[0]/length];
  const ds = (v[0]*a[0]+v[1]*a[1])/(length*length);
  const dn = [-a[1]/length-n[0]*ds, a[0]/length-n[1]*ds];
  return {
    p: axes(i=>p[i] + inset*n[i] - inset),
    v: axes(i=>v[i] + inset*dn[i]),
  };
}

function reverseMirror(segments: Cubic[]): Cubic[] {
  const mirror = ([x,y]: Point): Point => [y,x];
  return segments.slice().reverse().map(([p0,p1,p2,p3]) =>
    [mirror(p3),mirror(p2),mirror(p1),mirror(p0)]);
}

/** Canonical curve from the left edge (0, extent) toward the bottom edge,
 * with inward parallel offset, approximated by short tangent-matched cubics.
 */
export function insetScreenCorner(profile: CornerCurve, inset = 8): CornerShape {
  const [R,A,D,B] = profile;
  if (R <= inset || !R) return { extent: 0, segments: [] };
  const P: Cubic = [[0,R],[0,A],[D-B,D+B],[D,D]];
  const half: Cubic[] = [];
  const steps = 12;
  for (let i=0; i<steps; i++) {
    const a = insetSample(P,i/steps,inset), b = insetSample(P,(i+1)/steps,inset);
    // An inset larger than local curvature radius can collapse a tiny
    // corner. Treat it as a square rather than drawing a self-crossing path.
    if ([...a.p,...b.p].some(x=>x < -0.001) || a.v[0] < -0.001 || a.v[1] > 0.001 ||
        b.v[0] < -0.001 || b.v[1] > 0.001) return { extent: 0, segments: [] };
    const c1 = axes(j=>a.p[j]+a.v[j]/(3*steps));
    const c2 = axes(j=>b.p[j]-b.v[j]/(3*steps));
    half.push([a.p,c1,c2,b.p]);
  }
  return { extent: R-inset, segments: [...half, ...reverseMirror(half)] };
}

// Fitted to the previous native iOS 26.5 sheet's measured upper contour.
// This is a direct shape fit, not a CSS border-radius value.
const top: CornerShape = { extent: 43, segments: [[[0,43],[0,13.25],[13.25,0],[43,0]]] };

export function drawerPath(width: number, height: number, profile: ScreenCornerProfile, inset = 8, landscape = false, screenAligned = true) {
  let left = screenAligned ? insetScreenCorner(profile.left, inset) : top;
  let right = screenAligned ? insetScreenCorner(profile.right, inset) : top;
  if (landscape && profile.asymmetric) {
    // Browser orientation does not establish which display edge is folded.
    // Use the larger corner on both sides rather than guessing.
    left = right = left.extent >= right.extent ? left : right;
  }
  if (!(width > 0 && height > 0)) return '';
  const scale = Math.min(1, width/(top.extent*2), width/(left.extent+right.extent),
    height/(top.extent+Math.max(left.extent,right.extent)));
  const num = (x: number) => Number(x.toFixed(3));
  const point = ([x,y]: Point) => `${num(x)} ${num(y)}`;
  const commands: string[] = [];
  const line = (x: number,y: number) => commands.push('L'+point([x,y]));
  function corner(shape: CornerShape, map: (x: number, y: number) => Point, reverse = false) {
    const segments = reverse ? shape.segments.slice().reverse().map(s=>s.slice().reverse()) : shape.segments;
    for (const segment of segments) {
      commands.push('C' + segment.slice(1).map(p=>point(map(p[0]*scale,p[1]*scale))).join(' '));
    }
  }
  commands.push('M'+point([top.extent*scale,0]));
  line(width-top.extent*scale,0);
  corner(top,(x,y)=>[width-x,y],true);
  line(width,height-right.extent*scale);
  corner(right,(x,y)=>[width-x,height-y]);
  line(left.extent*scale,height);
  corner(left,(x,y)=>[x,height-y],true);
  line(0,top.extent*scale);
  corner(top,(x,y)=>[x,y]);
  commands.push('Z');
  return commands.join(' ');
}
