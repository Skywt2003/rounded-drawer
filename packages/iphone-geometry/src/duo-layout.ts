import type { SafariViewportMetrics } from './safari-layout.ts';
import type { ScreenMetrics } from './iphone-corners.ts';

export type DuoMode = 'cover-full-width' | 'cover-portrait' | 'cover-landscape' | 'inner-portrait' | 'inner-landscape' | 'split-view';

export type DuoSafariLayout = 'bottom' | 'top' | 'separate' | 'vertical' | 'vertical-expanded' | 'single' | 'unknown';

export function inferDuoLayout(screen: ScreenMetrics, metrics: SafariViewportMetrics) {
  const { viewportWidth = NaN, smallViewportHeight = NaN, largeViewportHeight = NaN } = metrics;
  // The iOS Simulator's iPhone Duo reports a cover lvh of 614.66 (the device
  // reports 617.66), so allow 4px rather than 2.
  const near = (value: number, expected: number) => Math.abs(value - expected) <= 4;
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
    mode: DuoSafariLayout | 'not-applicable', top: number | null,
  ) => ({ duoMode, width, height, mode, top });

  // The standalone cover spans the panel. Its status area is a CSS safe
  // area inside the viewport, even when display-mode: browser also matches.
  if (metrics.standalone) {
    if (signature(466, 678, 678) && metrics.viewportHeight === 678)
      return result('cover-full-width', 466, 678, 'not-applicable', 0);
    if (signature(678, 466, 466) && metrics.viewportHeight === 466) {
      const landscape = metrics.orientation === 'landscape-primary' || metrics.orientation === 'landscape-secondary';
      return result('cover-full-width', 678, 466, 'not-applicable', landscape ? 0 : null);
    }
    return null;
  }
  if (metrics.browserMode === false) return null;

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

  // Separate adds a 48px tab strip. Vertical reserves 84px on the left.
  // Single describes the full-width layout shared by both one-tab settings.
  // It cannot establish how many tabs exist in other groups or windows.
  if (signature(669, 819, 902)) return result('inner-portrait', 669, 951, 'separate', topBarOrigin(951));
  if (signature(585, 867, 902)) return result('inner-portrait', 669, 951, 'vertical', topBarOrigin(951));
  if (signature(669, 867, 902)) return result('inner-portrait', 669, 951, 'single', topBarOrigin(951));
  if (signature(951, 537, 620)) return result('inner-landscape', 951, 669, 'separate', topBarOrigin(669));
  if (signature(867, 585, 620)) return result('inner-landscape', 951, 669, 'vertical', topBarOrigin(669));
  // On the iOS 27.3 simulator the docked sidebar resizes from 220 to 400px.
  // Use the inner panel width even when screen still reports the cover.
  const sidebarWidth = 951 - viewportWidth;
  if (sidebarWidth >= 220 && sidebarWidth <= 400 && near(smallViewportHeight, 585) && near(largeViewportHeight, 620))
    return result('inner-landscape', 951, 669, 'vertical-expanded', topBarOrigin(669));
  if (signature(951, 585, 620)) return result('inner-landscape', 951, 669, 'single', topBarOrigin(669));

  // Split View follows the outer display preference, with its own window bounds.
  if (signature(385, 581, 669)) return result('split-view', 951, 669, 'top', topBarOrigin(669));
  if (signature(385, 571, 609)) {
    const visible = metrics.visualViewportHeight ?? NaN;
    const atDocumentOrigin = near(metrics.visualViewportOffsetTop ?? 0, 0);
    const knownBottom = visible >= smallViewportHeight - 2 && visible <= largeViewportHeight + 2;
    return result('split-view', 951, 669, 'bottom', atDocumentOrigin && knownBottom ? 0 : null);
  }
  return null;
}
