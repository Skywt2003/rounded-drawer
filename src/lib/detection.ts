import { inferDuoLayout } from './duo-layout.ts';
import { inferIPhone, type ScreenMetrics } from './iphone-corners.ts';
import { getDrawerCornerProfile, getMobileSafariMajorVersion, getSafariDocumentTopInset, getSafariToolbarSideInset, inferSafariToolbarMode, type SafariToolbarMode, type SafariViewportMetrics } from './drawer-geometry.ts';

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
  const measuredProfile = getDrawerCornerProfile(device);
  // Rotation puts either both hinge-side or both outer-edge corners at the bottom.
  const mirroredCover = duo?.mode === 'duo-cover-landscape' && metrics.orientation === 'landscape-primary';
  const coverBottomCorner = mirroredCover ? measuredProfile.left : measuredProfile.right;
  const profile = duo?.mode === 'duo-cover-landscape' && duo.top !== null
    ? {...measuredProfile, left: coverBottomCorner, right: coverBottomCorner, asymmetric: false}
    : measuredProfile;
  const ios26OrAbove = device.isIPhone && iosMajorVersion >= 26;
  const standardMode: SafariToolbarMode | 'not-applicable' = safari ? inferSafariToolbarMode(device, metrics) : 'not-applicable';
  const mode = duo?.mode ?? standardMode;
  const hasCornerData = device.models.length > 0 && profile.status !== 'fallback';
  const standard = standardMode === 'compact' || standardMode === 'bottom' || standardMode === 'top';
  const underToolbar = hasCornerData && safari && ios26OrAbove && (duo ? duo.top !== null : standard);
  const topInset = underToolbar
    ? (Number.isFinite(override) ? override : (duo ? duo.top : standard ? getSafariDocumentTopInset(device, metrics, standardMode) : null))
    : null;
  const toolbarSideInset = underToolbar && standard ? getSafariToolbarSideInset(device, standardMode) : null;
  const screenWidth = duo && underToolbar ? duo.width : null;
  const screenHeight = duo?.height ?? device.height;
  const toolbarRail = duo && underToolbar && duo.mode.startsWith('duo-cover-') ? Math.max(0, duo.width - (metrics.viewportWidth ?? duo.width)) : 0;
  const visibleBottom = metrics.visualViewportHeight !== undefined && Number.isFinite(metrics.visualViewportHeight)
    ? metrics.visualViewportHeight + (metrics.visualViewportOffsetTop ?? 0)
    : null;
  return { device, safari, ios26OrAbove, mode, profile, hasCornerData, underToolbar, topInset, visibleBottom, toolbarSideInset, screenWidth, screenHeight, toolbarRail, mirroredCover, duoToolbar: duo?.toolbar ?? null };
}

export function detectEnvironment() {
  const rootStyle = getComputedStyle(document.documentElement);
  const value = new URLSearchParams(location.search).get('top');
  return inferEnvironment({width: screen.width, height: screen.height, dpr: devicePixelRatio}, {
    userAgent: navigator.userAgent,
    orientation: screen.orientation?.type,
    portrait: screen.width < screen.height && matchMedia('(orientation: portrait)').matches,
    largeViewportHeight: parseFloat(rootStyle.getPropertyValue('--large-viewport-height')),
    smallViewportHeight: parseFloat(rootStyle.getPropertyValue('--small-viewport-height')),
    viewportWidth: innerWidth,
    scale: visualViewport?.scale,
    visualViewportHeight: visualViewport?.height,
    visualViewportOffsetTop: visualViewport?.offsetTop,
    standalone: navigator.standalone === true || !matchMedia('(display-mode: browser)').matches,
  }, value?.trim() ? Number(value) : NaN);
}
