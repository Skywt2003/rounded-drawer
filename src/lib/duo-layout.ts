import type { SafariViewportMetrics } from './drawer-geometry.ts';
import type { ScreenMetrics } from './iphone-corners.ts';

type DuoLayout = 'duo-cover-portrait' | 'duo-cover-landscape' | 'duo-inner-portrait' | 'duo-inner-landscape' | 'duo-inner-window';

export function inferDuoLayout(screen: ScreenMetrics, metrics: SafariViewportMetrics) {
  const { viewportWidth = NaN, smallViewportHeight = NaN, largeViewportHeight = NaN } = metrics;
  const near = (value: number, expected: number) => Math.abs(value - expected) <= 2;
  const signature = (width: number, small: number, large: number) =>
    near(viewportWidth, width) && near(smallViewportHeight, small) && near(largeViewportHeight, large);
  if (screen.dpr !== 3 || metrics.standalone || metrics.scale !== 1) return null;
  const short = Math.min(screen.width, screen.height);
  const long = Math.max(screen.width, screen.height);
  const cover = short === 466 && long === 678;
  const inner = short === 669 && long === 951;
  if (!cover && !inner) return null;

  // Safari can retain the previous panel's screen dimensions across a fold.
  // The complete viewport signature identifies which panel the page occupies.
  const result = (
    mode: DuoLayout, width: number, height: number,
    toolbar: 'bottom' | 'top' | null, top: number | null,
  ) => ({ mode, width, height, toolbar, top });

  // Top Safari moves the visual viewport down from the screen origin. On
  // the measured Duo layouts it still reaches the physical bottom edge.
  const topBarOrigin = (height: number) => {
    const visible = metrics.visualViewportHeight;
    const bottom = (visible ?? NaN) + (metrics.visualViewportOffsetTop ?? 0);
    return visible !== undefined && bottom >= smallViewportHeight - 2 &&
      bottom <= Math.min(height, largeViewportHeight) + 2 ? Math.max(0, height - bottom) : null;
  };

  if (signature(382, 580, 618)) return result('duo-cover-portrait', 466, 678, 'bottom', 0);
  if (signature(382, 590, 678)) return result('duo-cover-portrait', 466, 678, 'top', topBarOrigin(678));

  const coverBottom = signature(594, 368, 406);
  const coverTop = signature(594, 378, 466);
  if (coverBottom || coverTop) {
    const landscape = metrics.orientation === 'landscape-primary' || metrics.orientation === 'landscape-secondary';
    const top = landscape ? (coverTop ? topBarOrigin(466) : 0) : null;
    return result('duo-cover-landscape', 678, 466, coverTop ? 'top' : 'bottom', top);
  }

  if (signature(669, 819, 902) || signature(669, 867, 902))
    return result('duo-inner-portrait', 669, 951, 'top', topBarOrigin(951));
  if (signature(951, 537, 620) || signature(951, 585, 620))
    return result('duo-inner-landscape', 951, 669, 'top', topBarOrigin(669));
  if (signature(385, 571, 609)) return result('duo-inner-window', 951, 669, null, null);
  return null;
}
