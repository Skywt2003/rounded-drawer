# iPhone Duo Home Screen web app viewport

Simulator evidence for the iPhone Duo when a page is added to the Home Screen
with **Open as Web App** enabled (`navigator.standalone === true`). Physical
outer-display measurements are in [`physical/`](physical/README.md); there the
portrait web app viewport is 466 × 678 rather than the simulator's 382 × 678,
system cards use four outer-edge corners 6px inside the screen, and native app
sheets use the Safari sheet's bottom corners with 48px top corners.

## Environment

- Device type `com.apple.CoreSimulator.SimDeviceType.iPhone-Duo`, runtime
  `com.apple.CoreSimulator.SimRuntime.iOS-27-2-iPhone19-4` (27.2, 24B91016s).
- A dedicated research simulator was slimmed with
  `simslim on <udid> --except web,widgets` (WebBookmarks keeps Home Screen web
  clips working; PosterBoard keeps the Home Screen rendering).
- Page: `tools/safari-collection/probe.html` served by
  `tools/safari-collection/server.py` on loopback port 4388. The probe has no
  web app manifest or `apple-mobile-web-app-*` meta tags.
- UI driven with AXe (`axe tap`, `axe rotate`, `axe hinge set`); screenshots
  with `xcrun simctl io <udid> screenshot --display=<1|3>` (1 = outer, 3 = inner).

## Procedure

1. Open the probe in Safari on the outer display and confirm the Safari
   baseline matches the existing Duo test fixture (382 × 580, `lvh` 617.65625).
2. Page menu → Share → Show More → Add to Home Screen, with Open as Web App on.
3. Launch from the Home Screen icon. For each inner orientation, terminate
   `com.apple.webapp` and relaunch from the icon so `scrollY` is 0. The outer
   Home Screen does not rotate, so outer landscape states are rotated from a
   fresh portrait launch.
4. The screen-space origin comes from the magenta page markers: the first
   marker is at document y = 36 (24px plus the collapsed 12px `h1` margin) and
   x = 12.

## Results (CSS px)

| State | Viewport | `lvh` | Screen origin | Safe area bottom |
| --- | --- | --- | --- | --- |
| Safari outer portrait (baseline) | 382 × 580 | 617.65625 | 0, 0 | 0 |
| Web app outer portrait | 382 × 678 | 678 | 0, 0 | 34 |
| Web app outer landscape-primary | 594 × 466 | 466 | 84, 0 | 34 |
| Web app outer landscape-secondary | 594 × 466 | 466 | 0, 0 | 34 |
| Web app inner portrait (primary and secondary) | 669 × 869 | 951 | 0, 82 | 34 |
| Web app inner landscape (primary and secondary) | 867 × 669 | 669 | 0, 0 | 34 |

Observations:

- The outer display keeps the same 84px status rail as Safari. Without the
  Safari toolbar the viewport spans the full 678px screen height. As in Safari,
  the rail is on the left in landscape-primary and on the right otherwise.
- The inner display also reserves an 84px rail on the right in **both**
  landscape orientations (Safari's inner layout has no rail and a top toolbar).
- Inner portrait reserves an 82px status strip at the top; the viewport ends at
  the physical bottom edge (82 + 869 = 951).
- In this simulator, `safe-area-inset-*` reports 0 except bottom = 34 in every web app state. The physical iOS 27.3 cover web app also reports right = 84 (`physical/`).
- `screen.width/height` stays at the outer panel's 466 × 678 after unfolding,
  matching the existing Safari note in `duo-layout.ts`.
- `matchMedia('(display-mode: browser)')` still matched without a manifest;
  `navigator.standalone` is the reliable signal here.
- Rotating the inner display from portrait to landscape leaves `svh` at the
  portrait value 587 (669 - 82) while the viewport and visual viewport are
  already 867 × 669. A fresh landscape launch reports 669.

## Rendering check

With the demo added to the Home Screen, the open sheet surface was located in
screenshots in every orientation of both displays (outer portrait and inner
landscape after a fresh launch; the others after rotating, folding or unfolding
with the drawer open). It was 8px from the left, right and bottom screen edges
and followed the measured bottom contours, with hinge-side 8px arcs on the outer
display.

On the inner display in landscape, extending the sheet under the rail made the
content 951px wide and WebKit zoomed the page out to fit
(`visualViewport.scale` 0.9117, `innerWidth` 951). That changed the viewport
signature and toggled the layout repeatedly. `shrink-to-fit=no` in the viewport
meta tag prevents the zoom; without it the detector keeps the
viewport-contained fallback for that state.

Split View and a manifest with `display: standalone` were not measured.

## Files

- `<state>.json`: the last sample received before that state's screenshot
  (screenshots are not committed), with the marker-derived screen origin.
- `viewport-summary.csv`: one row per state.
- `raw-samples.jsonl`: every probe sample from the session, including Safari
  and transient rotation samples.
