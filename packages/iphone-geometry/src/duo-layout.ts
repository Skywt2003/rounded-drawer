import type { SafariViewportMetrics } from './safari-layout.ts';
import type { ScreenMetrics } from './iphone-corners.ts';

export type DuoMode = 'cover-portrait' | 'cover-landscape' | 'inner-portrait' | 'inner-landscape' | 'inner-window';

export function inferDuoLayout(screen: ScreenMetrics, metrics: SafariViewportMetrics) {
  const { viewportWidth = NaN, smallViewportHeight = NaN, largeViewportHeight = NaN } = metrics;
  const near = (value: number, expected: number) => Math.abs(value - expected) <= 2;
  const signature = (width: number, small: number, large: number) =>
    near(viewportWidth, width) && near(smallViewportHeight, small) && near(largeViewportHeight, large);
  if (screen.dpr !== 3 || metrics.scale !== 1) return null;
  const short = Math.min(screen.width, screen.height);
  const long = Math.max(screen.width, screen.height);
  const cover = short === 466 && long === 678;
  const inner = short === 669 && long === 951;
  if (!cover && !inner) return null;

  // Safari can retain the previous panel's screen dimensions across a fold.
  // The complete viewport signature identifies which panel the page occupies.
  const result = (
    duoMode: DuoMode, width: number, height: number,
    mode: 'bottom' | 'top' | 'unknown' | 'standalone', top: number | null,
  ) => ({ duoMode, width, height, mode, top });

  // Home Screen web apps have no Safari toolbar. The outer display and inner
  // landscape keep an 84px status rail on one side; inner portrait reserves an
  // 82px status strip above the viewport. See evidence/duo-standalone/.
  if (metrics.standalone) {
    // The iOS 27.2 simulator reserves the status rail beside the viewport; a
    // physical Duo on iOS 27.3 spans the screen, overlays the status rail and
    // reports it as safe-area-inset-right.
    // On the physical device the viewport spans the whole panel in every pose
    // measured so far, and the status rail is a side safe-area inset.
    if (signature(382, 678, 678) || signature(466, 678, 678)) return result('cover-portrait', 466, 678, 'standalone', 0);
    if (signature(951, 669, 669)) return result('inner-landscape', 951, 669, 'standalone', 0);
    if (signature(669, 951, 951)) return result('inner-portrait', 669, 951, 'standalone', 0);
    if (signature(678, 466, 466)) return result('cover-landscape', 678, 466, 'standalone', 0);
    if (signature(594, 466, 466)) {
      // The rail side follows the orientation, as in Safari.
      const landscape = metrics.orientation === 'landscape-primary' || metrics.orientation === 'landscape-secondary';
      return result('cover-landscape', 678, 466, 'standalone', landscape ? 0 : null);
    }
    if (signature(669, 869, 951)) return result('inner-portrait', 669, 951, 'standalone', 82);
    // Extending the sheet under this rail widens the content. On the inner
    // display WebKit then zooms out to fit unless shrink-to-fit is disabled,
    // which changes the viewport and would toggle the layout repeatedly.
    // After rotating from portrait, WebKit keeps the portrait small viewport
    // (669 - 82) while the visual viewport already spans the full height.
    const innerLandscape = signature(867, 669, 669) ||
      (signature(867, 587, 669) && near(metrics.visualViewportHeight ?? NaN, 669));
    if (innerLandscape && metrics.shrinkToFit === false)
      return result('inner-landscape', 951, 669, 'standalone', 0);
    return null;
  }

  // Top Safari moves the visual viewport down from the screen origin. On
  // the measured Duo layouts it still reaches the physical bottom edge.
  const topBarOrigin = (height: number) => {
    const visible = metrics.visualViewportHeight;
    const bottom = (visible ?? NaN) + (metrics.visualViewportOffsetTop ?? 0);
    return visible !== undefined && bottom >= smallViewportHeight - 2 &&
      bottom <= Math.min(height, largeViewportHeight) + 2 ? Math.max(0, height - bottom) : null;
  };

  if (signature(382, 580, 618)) return result('cover-portrait', 466, 678, 'bottom', 0);
  if (signature(382, 590, 678)) return result('cover-portrait', 466, 678, 'top', topBarOrigin(678));

  const coverBottom = signature(594, 368, 406);
  const coverTop = signature(594, 378, 466);
  if (coverBottom || coverTop) {
    const landscape = metrics.orientation === 'landscape-primary' || metrics.orientation === 'landscape-secondary';
    const top = landscape ? (coverTop ? topBarOrigin(466) : 0) : null;
    return result('cover-landscape', 678, 466, coverTop ? 'top' : 'bottom', top);
  }

  if (signature(669, 819, 902) || signature(669, 867, 902))
    return result('inner-portrait', 669, 951, 'top', topBarOrigin(951));
  if (signature(951, 537, 620) || signature(951, 585, 620))
    return result('inner-landscape', 951, 669, 'top', topBarOrigin(669));
  if (signature(385, 571, 609)) {
    const visible = metrics.visualViewportHeight ?? NaN;
    const atDocumentOrigin = near(metrics.visualViewportOffsetTop ?? 0, 0);
    const knownBottom = visible >= smallViewportHeight - 2 && visible <= largeViewportHeight + 2;
    return result('inner-window', 951, 669, 'unknown', atDocumentOrigin && knownBottom ? 0 : null);
  }
  return null;
}
