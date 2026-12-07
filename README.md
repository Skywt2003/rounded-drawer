# Rounded Drawer

Experimental web drawers that extend behind Safari's Liquid Glass toolbar and align their bottom corners with the physical device screen.

## Run

The demo uses React, strict TypeScript, Vite, and Base UI. Use Node.js 22.18+ on the 22.x line or Node.js 24+, and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm typecheck
pnpm test
pnpm build
```

The internal dev domain is http://drawer-test.dev.skywt/ and Vite uses port 4345. The static build in `dist/` includes the demo, device data pages and [Safari toolbar probe](toolbar-probe.html?locked).

## Current demo

The main page retains the original SVG geometry and absolute root document placement in eligible Compact, Bottom and Top Safari, and uses a viewport-clipped fallback for other browsers. Base UI handles focus, dismissal, and swipe interaction. Its transform transition samples the measured 400/42 spring as a CSS easing.

The UI lists inferred iPhone model candidates, Safari UA classification, inferred toolbar mode, and whether under-toolbar rendering is enabled. The eligibility adapter (`src/lib/detection.ts`) requires a known model corner profile (including square screens), Safari, and one of the three recognized toolbar modes. Non-Safari is not applicable; Safari with unmatched geometry is unknown. Compact, Bottom and Top are inferred from both measured viewport bounds for the known screen profile. The dataset is published on /devices, with a separate raw-data page for each of the 31 measured models. The `?top=…` override affects only an already eligible screen-relative layout. Append `?record` to run three drawer cycles automatically.

Theme follows the system by default, with light/dark overrides, and language defaults to Chinese for a Chinese locale and English otherwise. Both choices persist in localStorage. The dark theme's main fills were sampled from a separate native UIKit app on the iPhone 17 Pro simulator (iOS 26.5): background `#1c1c1e`, drawer `#2e2e2f`, close control `#232324`. [Closed sample](evidence/drawer-dark-closed.png) and [open sample](evidence/drawer-dark-open.png). These are sampled surface colors, not a reproduction of the native Liquid Glass material.

Verified the React demo itself on iPhone 17 Pro / iOS 26.5 Simulator Safari Compact: both eligibility booleans are true, the SVG sheet extends beneath the toolbar, and the top status-bar tint dims. See [dark closed](evidence/react-demo-dark-closed.png) and [dark open](evidence/react-demo-dark-open.png). Chromium also verified language/theme persistence and Escape dismissal with trigger focus restoration. No new physical-device or frame-rate measurement was performed.

## Repository layout

```text
.
├── index.html                       Main demo entry
├── toolbar-probe.html               Safari viewport measurement entry
├── src/
│   ├── main.tsx, styles.css          Demo entry and shared styles
│   ├── toolbar-probe.ts             Browser viewport measurement
│   ├── locales.ts                  Localized strings
│   ├── components/                  Drawer and preference controls
│   ├── pages/                       Device measurement pages
│   └── lib/                         Browser detection, geometry and spring functions
├── tests/                           Node regression tests
├── tools/
│   ├── native/                      Simulator probes and UIKit demo sources
│   ├── analysis/                    Recording analysis, curve fitting and geometry checks
│   └── safari-collection/           Batch collection and summarization
├── evidence/                        Screenshots, measurement data and reports
├── package.json, pnpm-lock.yaml      Dependencies and scripts
├── pnpm-workspace.yaml               pnpm install configuration
├── tsconfig.json                    Strict TypeScript configuration
└── vite.config.ts                   Build entries and device data publishing
```

The HTML entry points live at the root so the demo and toolbar probe URLs work in development and static builds.

## Safari toolbar positioning

The screen-relative layout places the drawer’s bottom at `screen.height − topInset − 8px`.
The top inset is the distance from the physical top of the screen to the
document origin. The profile table now uses the measured Compact top origins
from all 31 iOS 26.5 simulator models. For 375×812 @3x, a 710px large viewport
matches iPhone 11 Pro geometry (44px origin); 704px matches the mini geometry
(50px origin). The shared screen corner profile still uses the conservative
mini curve.

Screen-based placement is gated by `inferSafariToolbarMode`: known portrait
iPhone Safari 26+, ordinary browser, 1× scale, matching viewport width, and a
measured small/large viewport pair within 2 CSS px. Compact has a 40px delta;
Bottom has a 94px or 100px delta depending on the screen group; Top reports
a large viewport approximately equal to the screen height and has an
expanded viewport 152px below the native top inset. All 279 captured states
across 31 models classify correctly in the regression test. All three modes
now experimentally enable screen-relative placement. Top mode adds 60px
to the native top origin when expanded and 44px when collapsed; the
intermediate origin is interpolated, not directly measured. Unknown
geometry uses the ordinary viewport drawer. `?top=50` adjusts placement
only if a supported mode was inferred.

The confirmation action stays inside the currently visible viewport,
with no extra gap beyond the toolbar or bottom safe area, while the drawer
surface reaches toward the physical screen edge. Without under-toolbar
rendering, the action instead has equal 24px side and bottom margins. Its position updates
with visual viewport geometry. The colors follow Apple's current system
blue values: light `#0088ff`, dark `#0091ff`.

The new classification is based on iOS 26.5 simulator geometry, with one
physical iPhone 12 mini Compact sample previously recorded on iOS 27.2.1.
The complete raw evidence is available on `/devices`, including native
measurements, corner fits and samples, viewport records, drawer validations,
raw time series, and screenshot links.

## Status bar dimming in Safari 26

The document scrim cannot directly paint the browser-owned region above the viewport. [WebKit's explanation of edge color extensions](https://bugs.webkit.org/show_bug.cgi?id=301756#c2) describes sampling a fixed or sticky surface at an obscured edge. Tested three variants on iPhone 17 Pro simulator / iOS 26.5:

- Changing both root and body canvas backgrounds to the scrim-composited color successfully dimmed the top, but also changed the bottom toolbar's tint, obscuring more of the drawer surface.
- A 4px fixed top color strip did not affect the status bar.
- A full-width 12px fixed top strip, empty and with `background-clip: text`, successfully matched the status bar to the scrim at rest in the open and closed states, without changing the root color or bottom toolbar. The invisible clip avoids painting a strip over the page during transitions. The color transition follows the scrim timing. This relies on a WebKit heuristic, not a public Safari tint API; see [the independent 11px sampler investigation](https://exsesx.dev/blog/en/safari-26-invisible-tint-sampler).

The React demo uses the final status-bar tint approach. [Failed small strip](evidence/status-bar/4px-edge-open.png), [root background alternative](evidence/status-bar/root-background-open.png), [final open](evidence/status-bar/12px-clip-open.png), [final closed](evidence/status-bar/12px-clip-closed.png). Exact frame-by-frame tint synchronization and physical iPhone validation are still open.

## Opening haptic feedback

On iPhone the open and confirm pills wrap actual native HTML switches (`<input type="checkbox" switch>`) whose checked state represents the drawer's open state. The demo uses these inputs as Base UI's Drawer Trigger and Close controls, preserving the hit targets and focus restoration. [WebKit added switch haptics in iOS 18](https://webkit.org/blog/15865/webkit-features-in-safari-18-0/); [iOS 26.5 reports](https://github.com/lochie/web-haptics/issues/41) indicate that a direct tap on the control is required. No synthetic click or delayed vibration is used. Other browsers keep the button and use a short Vibration API pulse only if supported. Automatic recordings do not request haptics. Physical feedback still needs iPhone verification.

## iPhone corner inference

`iphone-corners.ts` is a standalone, dependency-free ES module. It uses the iPhone user agent, orientation-normalized `screen.width` / `screen.height`, and `devicePixelRatio` to match logical screen profiles, then returns candidate models and their display corner radii. The demo displays the candidate names, reported screen dimensions and nominal radius. The radius remains lookup metadata; actual drawer geometry is now selected and constructed by `drawer-geometry.ts`. The existing Safari chrome calibration is unchanged.

- `inferIPhone({ userAgent, width, height, dpr })`: pure lookup, returning `models`, `modelStatus`, `radius`, `radiusCandidates` and `radiusStatus`.
- `detectIPhone()`: reads browser properties locally, without network requests.

Model names are candidates, not verified device identifiers. Several models share a profile (e.g. 402×874 @3x). At 375×812 @3x, the iPhone X/XS/11 Pro and mini models have different radii (39 and 44pt); we choose the larger radius to reduce clipping and show the ambiguity. Unmatched, non-iPhone and asymmetric foldable profiles return no uniform radius. The two recognized Duo profiles have their own measured SVG corner curves; the runtime drawer uses the device-independent viewport contour whenever none of the three supported toolbar modes is inferred. Display Zoom and browser emulation can produce misleading matches. Physical diagonal and native panel pixels are not independently exposed by browsers; multiplying CSS dimensions by DPR is not necessarily the panel resolution.

Sources: [DeviceAtlas client-side identification limitations](https://docs.deviceatlas.com/apis/clientside/latest/README.ClientSide.html), [iOS Ref logical and physical resolutions](https://iosref.com/res), [ScreenCorners reported radii](https://github.com/kylebshr/ScreenCorners), [supplementary simulator radius readings](https://bestlatestapps.com/tools/apple-device-screen-sizes/), [screens.guide measured profiles](https://screens.guide/). These nominal values are lookup data, not real-device measurements performed by this project.

Run the regression tests with `pnpm test`.

## Continuous SVG corner geometry

The current drawer does not use CSS `border-radius` for its surface. A single SVG path follows the ordinary absolutely positioned document element; it is resized only by geometry updates, not during the spring animation.

- `screen-corner-profiles.ts` contains distinct fitted cubic contours for 13 rounded-screen profile groups (including the separately measured X/mini variants and the two Duo displays). Older square-screen groups use straight bottom edges. Profile grouping still cannot identify every individual model uniquely.
- On Mac mini, `tools/native/measure-screen-corners.swift` rasterized each representative device's installed CoreSimulator framebuffer mask at 6 samples per logical point and sampled its alpha edge. No original Apple PDF assets are bundled. Top/bottom samples on each side use the more conservative silhouette; symmetry is assumed within each individual quarter corner.
- `tools/analysis/fit-screen-corners.py` fits two mirrored, tangent-matched cubic Béziers to each sampled corner. On sampled fit points, RMS errors were about 0.01–0.08pt. Air and 17 Pro have different fitted contours even though their nominal reported radii are both 62pt.
- `drawer-geometry.ts` offsets the fitted screen curve along its inward unit normal by the requested inset and uses tangent-matched cubic segments for the SVG. At 8px, the sampled nearest-distance check against the rasterized contour was 7.86–8.10 logical px across all rounded profiles. A very small corner can collapse to a square when inset exceeds its local curvature radius (Duo cover's small side). These are approximation measurements, not a guarantee of real hardware geometry or a perfect mathematical offset.
- The top corners use a shared continuous cubic fitted to the native sheet measurements (effective extent 43px); device independence is not yet verified. The earlier 38px CSS-radius approximation is no longer used.
- Actual iOS 26.5 Simulator Safari verified the new SVG surface remains visible beneath the Liquid Glass toolbar. See [masked screen screenshot](evidence/svg-drawer-screen-mask.png), [mask samples](evidence/screen-corner-samples.csv), [curve fits](evidence/screen-corner-fits.txt) and [inset gap check](evidence/screen-corner-inset-gaps.txt). Real-device verification is still outstanding.

Reproduce from the installed masks on a Mac with the measured simulator device types:

```sh
swift tools/native/measure-screen-corners.swift > /tmp/screen-corner-samples.csv
python3 tools/analysis/fit-screen-corners.py /tmp/screen-corner-samples.csv
node tools/analysis/measure-svg-gap.ts
```


## Native sheet spring measurement

On Mac mini, a native UIKit app (`tools/native/native-sheet-demo.swift`) presented a navigation controller using `.pageSheet` with the system's default `.medium()` detent and default animated presentation/dismissal. Three cycles were recorded with `simctl io recordVideo` on the iPhone 17 Pro simulator, iOS 26.5, @3x. No spring parameters were supplied to UIKit.

`tools/analysis/native-sheet-frames.swift` extracts the bright sheet's top edge at each video presentation timestamp. `tools/analysis/fit-native-sheet.py` normalizes the observed top edge between offscreen and resting positions and fits a zero-initial-velocity damped oscillator with a free sampling phase per transition. Unit mass is a convention; this is an observed approximation, not Apple's private implementation or a physical-device measurement.

| Direction | Median stiffness | Median damping | Per-cycle RMSE (normalized displacement) |
|---|---:|---:|---:|
| Open | 394.0 | 42.16 | 0.29–0.52% |
| Close | 400.0 | 41.72 | 0.34–0.80% |

The implementation uses common rounded parameters 400 / 42 (natural angular frequency 20 rad/s, damping ratio 1.05). Closed travel equals the sheet height plus the 8px inset; its top begins at the physical screen edge rather than an extra 32px below it.

The native screenshot has a 44px effective top-corner extent and a continuous contour ([sampled edge coordinates](evidence/native-sheet-corner.csv)). The earlier circular radius of 38px approximated the sampled contour (about 1px RMS excluding the first anti-aliased edge row); the current SVG uses the fitted continuous curve instead. The native close glyph is approximately 16 × 16pt; its control is approximated by a 44pt circle 15pt from the top and right. Native Liquid Glass material is not reproduced. Only this device/runtime was measured, so device independence of the top contour remains unverified.

To reproduce the native build on an Apple Silicon Mac with an iOS 26+ simulator:

```sh
export SIMULATOR_UDID=YOUR_SIMULATOR_UDID
mkdir -p /tmp/SheetDemo.app
cp tools/native/native-sheet-demo.Info.plist /tmp/SheetDemo.app/Info.plist
xcrun --sdk iphonesimulator swiftc -swift-version 6 -parse-as-library \
  -target arm64-apple-ios26.0-simulator tools/native/native-sheet-demo.swift \
  -o /tmp/SheetDemo.app/SheetDemo
xcrun simctl install "$SIMULATOR_UDID" /tmp/SheetDemo.app
# Start simctl io "$SIMULATOR_UDID" recordVideo native.mp4 in a separate terminal.
xcrun simctl launch "$SIMULATOR_UDID" net.skywt.rounded-sheet-measure --record
# Stop recording after the third dismissal.
swiftc -parse-as-library tools/analysis/native-sheet-frames.swift -o /tmp/native-sheet-frames
/tmp/native-sheet-frames native.mp4 > native-sheet-frames.csv
python3 tools/analysis/fit-native-sheet.py native-sheet-frames.csv
```

Evidence: [native frames](evidence/native-sheet-frames.csv), [fit results](evidence/native-sheet-fit.txt), [native open screenshot](evidence/native-sheet-open.png), [Safari frames](evidence/web-sheet-frames.csv), [Safari open screenshot](evidence/web-sheet-open.png), [Safari exit screenshot](evidence/web-sheet-exit.png) (shows actual drawer lettering under toolbar). The original recordings are at `/tmp/rounded-native-sheet.mp4` and `/tmp/rounded-web-sheet.mp4` on Linux and `/tmp/rounded-native-sheet/{native,web}.mp4` on Mac mini. Use `?record` on the web demo to automatically cycle through the same three open/close transitions. Safari’s toolbar obscures some offscreen frame measurements; the video does not establish a perfect frame-by-frame match.

## Historical positioning measurements

Tested in actual Safari on iPhone 17 Pro Simulator, iOS 26.5, on Mac mini (UDID 88CE40FD-6F45-4266-A764-EDAA9404ED11). Screenshots and videos were captured with simctl and copied back via SSH. This is simulator evidence, not physical-device certification.

1. Fixed/sticky elements at the edge trigger Safari's solid color extension; negative bottom / transform / viewport-fit=cover do not show the actual graphic behind the toolbar. Ordinary root document content does: an absolute drawer and normal-flow drawer showed patterned content and rounded edges under the toolbar.
2. The physical-inset prototype placed the drawer 8 CSS px from either side and the physical screen bottom. Measured screen 402×874 @3x, inner / visual height 714, lvh=754, dvh=svh=714, bottom safe area 0. Top chrome offset 62 px was manually determined for this specific simulator; it is **not** a universal value. Drawer local top=504 and bottom=804. The experimental radius 54 px is 62−8; CSS border-radius approximates rather than exactly reproduces Apple's continuous corner.
3. Absolute positioning plus scrollY correction works at rest, but event / requestAnimationFrame correction lags while WebKit asynchronously scrolls.
4. CSS and WAAPI scroll-driven animations counter-scroll with linear 1:1 transforms while remaining ordinary document content. Safari 26.4 introduced compositor-thread scroll animations. The measured prototype used a fixed 2200px range; document end, range updates, transformed overflow feedback, browser toolbar collapse/expansion and rubber-banding remain open.
5. The independent scroll container avoids compensation entirely (absolute drawer as sibling of nested native scroller). This changes normal document scroll architecture and browser toolbar behavior.

### Recorded comparison

Automatic smooth scroll to 900 px and return with a 750 ms main-thread busy loop. Five separate simulator recordings. The analyzer scanned for the top magenta drawer fill in the vertical center of each recorded frame and converted device pixels to CSS px at @3x. Analysis window 0.8–5.0s; baseline 1710 device pixels. Frame capture is not necessarily every display frame.

| Mode | Max observed vertical deviation (CSS px) | Missing drawer samples |
|---|---:|---:|
| event | >500 | 59/180 |
| raf | >500 | 38/194 |
| CSS timeline | 5 | 0/117 |
| JS WAAPI timeline | 8 | 0/94 |
| inner | 0 | 0/51 |

Not a physical-finger or inertial scrolling test; don't claim universal zero latency. Source frame readings are in `evidence/frames.csv`; screenshots in `evidence/`. Original videos and full-size screenshots remain in `/tmp/drawer-test-evidence/` on Linux and `/tmp/drawer-test-shots/` on Mac mini.

## Next research

- Verify real touch drag, inertia, elastic bounce, toolbar states and scroll range extremes on iPhone.
- Derive screen-relative geometry without a hardcoded top toolbar offset. There is no standard screen corner radius API.
- Validate iPhone corner inference on actual devices, especially the conflicting 375×812 @3x profiles and Display Zoom.
- Keep current experiment code distinct from eventual reusable package. Android may use UA Client Hints model and published AOSP resource values/Android Native RoundedCorner APIs as data sources; browser itself has no equivalent radius API.

## Sources

- [WebKit toolbar color extension explanation](https://bugs.webkit.org/show_bug.cgi?id=301756)
- [WebKit 26.4 threaded scroll-driven animations](https://webkit.org/blog/17862/)
- [iOS hardware radius observations](https://github.com/kylebshr/ScreenCorners)
- [CSS environment variables](https://drafts.csswg.org/css-env-1/)

## Safari toolbar layout probe

[toolbar-probe.html](toolbar-probe.html?locked) measures the small, large and
dynamic viewport, screen dimensions, visual viewport and safe-area values
without changing the drawer experiment. Toggle scroll lock and viewport-fit
for comparisons. On iPhone 17 Pro simulator, iOS 26.5, portrait, Compact,
viewport-fit=cover and locked root, the observed screen is 402×874,
inner/visual viewport is 402×714, svh/dvh=714, lvh/vh=754, both ordinary
safe-area insets are zero, and visual viewport offset is zero.
Thus lvh−svh=40 and screen.height−svh=160.
[Simulator screenshot](evidence/toolbar-modes/compact-locked.png).

On a physical iPhone 12 mini (iOS 27.2.1, Safari Compact, portrait), the
locked cover probe reported 375×812 @3x, inner/visual viewport 375×664,
svh/dvh=664, lvh/vh=704, both safe-area insets zero, and zero visual
viewport offset at 1× zoom. The pre-fix drawer was reproduced above the
toolbar: the scrim ended at screenshot row 2142 (@3x), giving a document
origin of `2142 / 3 − 664 = 50px`. With the 50px calibration the
drawer is positioned at document-space bottom `812 − 50 − 8 = 754px`,
90px past the visual viewport. This is a placement calculation; the
post-fix compositing result on hardware is pending.

The subsequent all-model iOS 26.5 simulator collection measured all three modes on 31 models (279 viewport states). See [raw offsets](evidence/all-iphone-26/safari-screen-offsets.csv) and the device data pages. The classifier uses the measured signatures with an unknown fallback; behavior on unmeasured OS versions and browser configurations still needs independent validation.
