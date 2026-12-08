import { inferIPhone, type ScreenMetrics } from './iphone-corners.ts';
import { getDrawerCornerProfile, getMobileSafariMajorVersion, getSafariDocumentTopInset, inferSafariToolbarMode, type SafariToolbarMode, type SafariViewportMetrics } from './drawer-geometry.ts';

// Safari UA identification is independent of the narrower geometry signature.
export function isSafari(userAgent: string) {
  return /\bSafari\//.test(userAgent) && /\bVersion\//.test(userAgent) &&
    !/\b(?:CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Chromium|Edg|OPR|DuckDuckGo|GSA|YaBrowser)\//i.test(userAgent);
}

export function inferEnvironment(screen: ScreenMetrics, metrics: SafariViewportMetrics, override = NaN) {
  const device = inferIPhone({ ...screen, userAgent: metrics.userAgent });
  const profile = getDrawerCornerProfile(device);
  const safari = isSafari(metrics.userAgent);
  const iosMajorVersion = safari ? getMobileSafariMajorVersion(metrics.userAgent)
    : Number(/\biPhone OS (\d+)/i.exec(metrics.userAgent)?.[1]);
  const ios26OrAbove = device.isIPhone && iosMajorVersion >= 26;
  const mode: SafariToolbarMode | 'not-applicable' = safari ? inferSafariToolbarMode(device, metrics) : 'not-applicable';
  const hasCornerData = device.models.length > 0 && profile.status !== 'fallback';
  const underToolbar = hasCornerData && safari && ios26OrAbove && (mode === 'compact' || mode === 'bottom' || mode === 'top');
  const topInset = underToolbar ? (Number.isFinite(override) ? override : getSafariDocumentTopInset(device, metrics, mode)) : null;
  const visibleBottom = metrics.visualViewportHeight !== undefined && Number.isFinite(metrics.visualViewportHeight)
    ? metrics.visualViewportHeight + (metrics.visualViewportOffsetTop ?? 0)
    : null;
  return { device, safari, ios26OrAbove, mode, profile, hasCornerData, underToolbar, topInset, visibleBottom };
}

export function detectEnvironment() {
  const rootStyle = getComputedStyle(document.documentElement);
  const value = new URLSearchParams(location.search).get('top');
  return inferEnvironment({width: screen.width, height: screen.height, dpr: devicePixelRatio}, {
    userAgent: navigator.userAgent,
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
