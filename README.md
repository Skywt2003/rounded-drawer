# Rounded Drawer

Experimental web drawers that extend behind Safari's Liquid Glass toolbar and align their bottom corners with the physical device screen.

## Run

No build step or dependencies:

```sh
python3 -m http.server 4345 --bind 127.0.0.1
```

The existing internal dev domain is http://drawer-test.dev.skywt/ (plain HTTP for the iOS simulator, whose trusted roots do not contain the lab CA). The host Caddy also serves HTTPS, but the simulator shows a certificate warning; do not bypass it.

- [Original fixed positioning test](index.html)
- [Absolute / normal flow / physical inset / scroll compensation tests](layers.html?mode=physical)
- [Scroll tracking comparison](scroll.html?mode=timeline)
- [JS ScrollTimeline](scroll.html?mode=waapi)
- [Independent scroll container](scroll.html?mode=inner)

## Verified findings

Tested in actual Safari on iPhone 17 Pro Simulator, iOS 26.5, on Mac mini (UDID 88CE40FD-6F45-4266-A764-EDAA9404ED11). Screenshots and videos were captured with simctl and copied back via SSH. This is simulator evidence, not physical-device certification.

1. Fixed/sticky elements at the edge trigger Safari's solid color extension; negative bottom / transform / viewport-fit=cover do not show the actual graphic behind the toolbar. Ordinary root document content does: an absolute drawer and normal-flow drawer showed patterned content and rounded edges under the toolbar.
2. The physical-inset prototype placed the drawer 8 CSS px from either side and the physical screen bottom. Measured screen 402×874 @3x, inner / visual height 714, lvh=754, dvh=svh=714, bottom safe area 0. Top chrome offset 62 px was manually determined for this specific simulator; it is **not** a universal value. Drawer local top=504 and bottom=804. The experimental radius 54 px is 62−8; CSS border-radius approximates rather than exactly reproduces Apple's continuous corner.
3. Absolute positioning plus scrollY correction works at rest, but event / requestAnimationFrame correction lags while WebKit asynchronously scrolls.
4. CSS and WAAPI scroll-driven animations counter-scroll with linear 1:1 transforms while remaining ordinary document content. Safari 26.4 introduced compositor-thread scroll animations. Our demo uses a fixed 2200px range; document end, range updates, transformed overflow feedback, browser toolbar collapse/expansion and rubber-banding remain open.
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

Not a physical-finger or inertial scrolling test; don't claim universal zero latency. Source frame readings are in `evidence/frames.csv`; screenshots in `evidence/`. Original videos and full-size screenshots remain in `/tmp/drawer-test-evidence/` on Linux and `/tmp/drawer-test-shots/` on Mac mini. The Swift analyzer is `tools/measure.swift` (macOS AVFoundation).

## Next research

- Verify real touch drag, inertia, elastic bounce, toolbar states and scroll range extremes on iPhone.
- Derive screen-relative geometry without a hardcoded top toolbar offset. There is no standard screen corner radius API.
- iPhone radius mapping using normalized logical screen width/height and DPR: measured device profiles are mostly unambiguous, except 375×812 @3x (39pt iPhone X/XS/11 Pro vs 44pt mini), and display zoom may alter reported dimensions.
- Keep current experiment code distinct from eventual reusable package. Android may use UA Client Hints model and published AOSP resource values/Android Native RoundedCorner APIs as data sources; browser itself has no equivalent radius API.

## Sources

- [WebKit toolbar color extension explanation](https://bugs.webkit.org/show_bug.cgi?id=301756)
- [WebKit 26.4 threaded scroll-driven animations](https://webkit.org/blog/17862/)
- [iOS hardware radius observations](https://github.com/kylebshr/ScreenCorners)
- [CSS environment variables](https://drafts.csswg.org/css-env-1/)
