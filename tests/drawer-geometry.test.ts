import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inferIPhone } from '../packages/iphone-geometry/src/iphone-corners.ts';
import { screenCornerProfiles } from '../packages/iphone-geometry/src/screen-corner-profiles.ts';
import { getScreenCornerProfile, getSafariTopInset, inferEnvironment, inferSafariToolbarMode } from '../packages/iphone-geometry/src/index.ts';
import { insetScreenCorner, drawerPath } from '../packages/rounded-drawer/src/drawer-geometry.ts';
const detect = (width: number,height: number,dpr=3,ua='iPhone') => inferIPhone({width,height,dpr,userAgent:ua});
const near = (a: number,b: number) => assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);

const safari = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) Version/26.5 Mobile/15E148 Safari/604.1';
const portraitSafari = { userAgent: safari, portrait: true };

test('portrait Safari has a top inset for every iOS 26 iPhone screen profile', () => {
  const profiles = [
    [375, 667, 2, 20], [375, 812, 3, 50], [390, 844, 3, 47], [393, 852, 3, 59],
    [402, 874, 3, 62], [414, 896, 2, 48], [414, 896, 3, 44], [420, 912, 3, 68],
    [428, 926, 3, 47], [430, 932, 3, 59], [440, 956, 3, 62],
  ];
  for (const [width, height, dpr, top] of profiles) {
    assert.equal(getSafariTopInset(detect(width, height, dpr), portraitSafari), top);
  }
  const shared = detect(375, 812);
  assert.equal(getSafariTopInset(shared, { ...portraitSafari, largeViewportHeight: 704 }), 50);
  assert.equal(getSafariTopInset(shared, { ...portraitSafari, largeViewportHeight: 710 }), 44);
});

test('Safari under-toolbar placement falls back outside its supported profiles', () => {
  for (const [width, height, dpr] of [[466, 678, 3], [669, 951, 3], [320, 568, 2], [400, 900, 3]]) {
    assert.equal(getSafariTopInset(detect(width, height, dpr), portraitSafari), null);
  }
  const device = detect(402, 874);
  assert.equal(getSafariTopInset(device, { ...portraitSafari, portrait: false }), null);
  assert.equal(getSafariTopInset(device, { ...portraitSafari, userAgent: safari.replace('26.5', '18.6') }), null);
  assert.equal(getSafariTopInset(device, { ...portraitSafari, userAgent: safari.replace('Version/', 'CriOS/') }), null);
});

test('select separate measured profiles even when display radius agrees', () => {
  const air=getScreenCornerProfile(detect(420,912));
  const pro=getScreenCornerProfile(detect(402,874));
  assert.ok(air && pro);
  assert.equal(air.id,'iPhone Air');
  assert.equal(pro.id,'iPhone 17 Pro');
  assert.notDeepEqual(air.left,pro.left);
  assert.equal(getScreenCornerProfile(detect(375,812))?.id,'iPhone 13 mini');
  assert.equal(getScreenCornerProfile(detect(375,667,2))?.id,'square');
  assert.equal(getScreenCornerProfile(detect(466,678))?.id,'iPhone Duo (cover screen)');
  assert.equal(getScreenCornerProfile(detect(466,678,3,'Android')),null);
});

test('all measured profiles yield valid paths and tangent-matched inset curves', () => {
  for (const profile of Object.values(screenCornerProfiles)) {
    for (const spec of [profile.left,profile.right]) {
      const shape=insetScreenCorner(spec);
      if (shape.extent===0) { assert.equal(shape.segments.length,0); continue; }
      const p=shape.segments;
      const last = p.at(-1);
      assert.ok(last);
      near(p[0][0][0],0);
      near(p[0][0][1],spec[0]-8);
      near(last[3][0],spec[0]-8);
      near(last[3][1],0);
      near(p[0][1][0],0); // tangent to left edge
      near(last[2][1],0); // tangent to bottom edge
      for(let i=1;i<p.length;i++) {
        for(let axis=0;axis<2;axis++) {
          near(p[i-1][3][axis],p[i][0][axis]);
          near(p[i-1][3][axis]-p[i-1][2][axis],p[i][1][axis]-p[i][0][axis]);
        }
      }
    }
    for (const [w,h] of [[404,456],[32,40]]) {
      const d=drawerPath(w,h,profile);
      assert.ok(d.startsWith('M'));
      assert.ok(d.endsWith('Z'));
      assert.doesNotMatch(d,/NaN|Infinity|undefined/);
    }
  }
});

test('top corners are continuous even for square screens; invalid size returns no path', () => {
  const profile=getScreenCornerProfile(detect(375,667,2));
  assert.ok(profile);
  assert.equal(insetScreenCorner(profile.left).extent,0);
  assert.match(drawerPath(359,333,profile),/L359 333 L0 333/);
  assert.equal(drawerPath(0,333,profile),'');
});

test('Duo cover uses 8px circular arcs at the drawer’s hinge-side bottom corners', () => {
  const screen = { width: 466, height: 678, dpr: 3 };
  const metrics = { userAgent: safari.replace('26.5', '27.2'), scale: 1 };
  const portrait = inferEnvironment(screen, { ...metrics, portrait: true, viewportWidth: 382,
    smallViewportHeight: 580, largeViewportHeight: 617.65625, visualViewportHeight: 580 });
  const landscape = { ...metrics, portrait: false, viewportWidth: 594,
    smallViewportHeight: 368, largeViewportHeight: 405.65625, visualViewportHeight: 368 };
  const railLeft = inferEnvironment(screen, { ...landscape, orientation: 'landscape-primary' });
  const railRight = inferEnvironment(screen, { ...landscape, orientation: 'landscape-secondary' });
  assert.ok(portrait.profile && railLeft.profile && railRight.profile);

  const portraitPath = drawerPath(450, 300, portrait.profile, { environment: portrait });
  assert.match(portraitPath, /L8 300 A8 8 0 0 1 0 292 L0 43/);
  assert.equal(portraitPath.match(/A/g)?.length, 1);
  const mirroredPath = drawerPath(662, 300, railLeft.profile, { environment: railLeft });
  assert.match(mirroredPath, /L662 292 A8 8 0 0 1 654 300 L8 300 A8 8 0 0 1 0 292/);
  assert.doesNotMatch(drawerPath(662, 300, railRight.profile, { environment: railRight }), /A/);
  assert.doesNotMatch(drawerPath(366, 300, portrait.profile, { environment: portrait, screenAligned: false }), /A/);
});

test('Compact inference matches the measured simulator and physical phone signatures', () => {
  const metrics = { ...portraitSafari, scale: 1, standalone: false };
  for (const [width, height, small, large] of [[402, 874, 714, 754], [375, 812, 664, 704]]) {
    const device = detect(width, height);
    assert.equal(inferSafariToolbarMode(device, {
      ...metrics, viewportWidth: width, smallViewportHeight: small, largeViewportHeight: large
    }), 'compact');
  }
});

test('unmatched toolbar geometry, unsupported contexts and zoom fail closed', () => {
  const device = detect(402, 874);
  const measured = { ...portraitSafari, scale: 1, standalone: false, viewportWidth: 402,
    smallViewportHeight: 714, largeViewportHeight: 754 };
  for (const changes of [
    { smallViewportHeight: 640 }, // outside all measured signatures
    { smallViewportHeight: 654, largeViewportHeight: 694 }, // same delta, wrong large viewport
    { smallViewportHeight: 652, largeViewportHeight: 874 }, // synthetic top layout
    { smallViewportHeight: 0 }, { largeViewportHeight: NaN }, { smallViewportHeight: undefined },
    { scale: 1.1 }, { viewportWidth: 390 }, { standalone: true }, { portrait: false },
    { userAgent: safari.replace('26.5', '18.6') },
    { userAgent: safari.replace('Version/', 'CriOS/') },
  ]) assert.equal(inferSafariToolbarMode(device, { ...measured, ...changes }), 'unknown');
  assert.equal(inferSafariToolbarMode(detect(402, 874, 3, 'Android'), measured), 'unknown');
});

test('ordinary viewport drawer uses a device-independent four-corner contour', () => {
  const pro = getScreenCornerProfile(detect(402, 874));
  const square = getScreenCornerProfile(detect(375, 667, 2));
  assert.ok(pro && square);
  const fallback = { screenAligned: false };
  assert.equal(drawerPath(386, 357, pro, fallback), drawerPath(386, 357, square, fallback));
  assert.notEqual(drawerPath(386, 357, pro, fallback), drawerPath(386, 357, pro));
});
