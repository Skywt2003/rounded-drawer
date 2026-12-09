import { inferDuoLayout } from './duo-layout.ts';
import { inferIPhone, type ScreenMetrics } from './iphone-corners.ts';
import { getScreenCornerProfile } from './corner-profile.ts';
import type { CornerCurve } from './screen-corner-profiles.ts';
import { getMobileSafariMajorVersion, getSafariDocumentTopInset, getSafariToolbarSideInset, inferSafariToolbarMode, type SafariToolbarMode, type SafariViewportMetrics } from './safari-layout.ts';

// Fitted from the two divider-side Safari window contours on iOS 27.2.
const duoSplitCorner: CornerCurve = [42, 21.08, 8.79, 6.31];

// Safari UA identification is independent of the narrower geometry signature.
export function isSafari(userAgent: string) {
  return /\bSafari\//.test(userAgent) && /\bVersion\//.test(userAgent) &&
    !/\b(?:CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Chromium|Edg|OPR|DuckDuckGo|GSA|YaBrowser)\//i.test(userAgent);
}

export function inferEnvironment(screen: ScreenMetrics, metrics: SafariViewportMetrics, override = NaN) {
  const safari = isSafari(metrics.userAgent);
  const iosMajorVersion = safari ? getMobileSafariMajorVersion(metrics.userAgent)
    : Number(/\biPhone OS (\d+)/i.exec(metrics.userAgent)?.[1]);
  const duo = safari && iosMajorVersion >= 27 && /\biPhone\b/.test(metrics.userAgent)
    ? inferDuoLayout(screen, metrics) : null;
  const device = inferIPhone({ ...(duo ?? screen), dpr: screen.dpr, userAgent: metrics.userAgent });
  const measuredProfile = getScreenCornerProfile(device);
  // Rotation puts either both hinge-side or both outer-edge corners at the bottom.
  const duoMirroredCover = duo?.duoMode === 'cover-landscape' && metrics.orientation === 'landscape-primary';
  const coverBottomCorner = duoMirroredCover ? measuredProfile?.left : measuredProfile?.right;
  let profile = measuredProfile && coverBottomCorner && duo?.duoMode === 'cover-landscape' && duo.top !== null
    ? {...measuredProfile, left: coverBottomCorner, right: coverBottomCorner, asymmetric: false}
    : measuredProfile;
  if (duo?.duoMode === 'inner-window') {
    profile = {id: 'iPhone Duo (Split View)', left: duoSplitCorner, right: duoSplitCorner, asymmetric: false};
  }
  const ios26OrAbove = device.isIPhone && iosMajorVersion >= 26;
  const standardMode: SafariToolbarMode | 'not-applicable' = safari ? inferSafariToolbarMode(device, metrics) : 'not-applicable';
  const mode = duo?.mode ?? standardMode;
  const hasCornerData = profile !== null;
  const standard = standardMode === 'compact' || standardMode === 'bottom' || standardMode === 'top';
  // Geometry is available when a recognized layout establishes the document
  // origin, independently of whether a component can use the corner profile.
  const measuredTopInset = duo ? duo.top : standard ? getSafariDocumentTopInset(device, metrics, standardMode) : null;
  const topInset = measuredTopInset !== null && duo?.duoMode !== 'inner-window' && Number.isFinite(override)
    ? override : measuredTopInset;
  const split = duo?.duoMode === 'inner-window';
  const coverPortraitBottom = duo?.duoMode === 'cover-portrait' && duo.mode === 'bottom';
  const coverLandscapeBottom = duo?.duoMode === 'cover-landscape' && duo.mode === 'bottom';
  // On the Duo, portrait and Split View center the bottom pill within the
  // page. The landscape cover instead centers it across the physical display.
  const toolbarInsetIsPageRelative = split || coverPortraitBottom;
  const toolbarSideInset = toolbarInsetIsPageRelative ? 24
    : coverLandscapeBottom ? 172
    : standard && !duo ? getSafariToolbarSideInset(device, standardMode) : null;
  const displayWidth = duo?.width ?? device.width;
  const toolbarBaseWidth = toolbarInsetIsPageRelative ? metrics.viewportWidth ?? displayWidth : displayWidth;
  const toolbarWidth = toolbarSideInset === null ? null : toolbarBaseWidth - 2 * toolbarSideInset;
  const compactExpandedBottom = !duo && standardMode === 'bottom' && metrics.largeViewportHeight != null
    ? metrics.largeViewportHeight - 40 : null;
  const screenWidth = duo?.width ?? screen.width;
  const screenHeight = duo?.height ?? screen.height;
  const duoToolbarRail = duo && duo.top !== null && duo.duoMode.startsWith('cover-') ? Math.max(0, duo.width - (metrics.viewportWidth ?? duo.width)) : 0;
  const visibleBottom = metrics.visualViewportHeight !== undefined && Number.isFinite(metrics.visualViewportHeight)
    ? metrics.visualViewportHeight + (metrics.visualViewportOffsetTop ?? 0)
    : null;
  return { device, isSafari: safari, iosMajorVersion, landscape: screenWidth > screenHeight, largeViewportHeight: metrics.largeViewportHeight ?? null, ios26OrAbove, mode, profile, hasCornerData, topInset, visibleBottom, toolbarSideInset, toolbarWidth, compactExpandedBottom, screenWidth, screenHeight, duoToolbarRail, duoMirroredCover, duoMode: duo?.duoMode ?? null };
}

export type IPhoneEnvironment = ReturnType<typeof inferEnvironment>;

export function detectEnvironment(override = NaN): IPhoneEnvironment {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;top:0;left:0;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none';
  const small = document.createElement('div');
  const large = document.createElement('div');
  small.style.cssText = 'all:initial;display:block;height:100svh';
  large.style.cssText = 'all:initial;display:block;height:100lvh';
  probe.append(small, large);
  document.documentElement.append(probe);
  const smallViewportHeight = parseFloat(getComputedStyle(small).height);
  const largeViewportHeight = parseFloat(getComputedStyle(large).height);
  probe.remove();
  return inferEnvironment({width: screen.width, height: screen.height, dpr: devicePixelRatio}, {
    userAgent: navigator.userAgent,
    orientation: screen.orientation?.type,
    portrait: screen.width < screen.height && matchMedia('(orientation: portrait)').matches,
    largeViewportHeight,
    smallViewportHeight,
    viewportWidth: innerWidth,
    scale: visualViewport?.scale,
    visualViewportHeight: visualViewport?.height,
    visualViewportOffsetTop: visualViewport?.offsetTop,
    standalone: (navigator as Navigator & { standalone?: boolean }).standalone === true || !matchMedia('(display-mode: browser)').matches,
  }, override);
}

/** Subscribe to browser geometry changes and report an initial sample. */
export function subscribeEnvironment(listener: (environment: IPhoneEnvironment) => void, override = NaN) {
  const viewport = window.visualViewport;
  const orientation = window.screen.orientation;
  const refresh = () => listener(detectEnvironment(override));
  refresh();
  window.addEventListener('resize', refresh);
  window.addEventListener('pageshow', refresh);
  orientation?.addEventListener('change', refresh);
  viewport?.addEventListener('resize', refresh);
  viewport?.addEventListener('scroll', refresh);
  return () => {
    window.removeEventListener('resize', refresh);
    window.removeEventListener('pageshow', refresh);
    orientation?.removeEventListener('change', refresh);
    viewport?.removeEventListener('resize', refresh);
    viewport?.removeEventListener('scroll', refresh);
  };
}
