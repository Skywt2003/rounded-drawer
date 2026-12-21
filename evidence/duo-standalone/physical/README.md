# Physical iPhone Duo, outer display, portrait

Physical-device evidence: iPhone Duo on iOS 27.3. The Home Screen icons were
added on iOS 27.3 on 2026-12-22, the day of the measurements. Screenshots were
taken on the device and shared as 1375 × 2000 JPEGs (2.9506 px per CSS px for
the 466 × 678 screen). Screenshots are not committed; this file records the
values read from them.

## Viewport (`toolbar-probe.html?locked`)

| Context | Viewport | `svh` / `lvh` | Safe area bottom | Detected before the fix |
| --- | --- | --- | --- | --- |
| Safari tab | 382 × 580 | 580 / 618.65625 | 0 | `cover-portrait` · `bottom` |
| Home Screen web app | **466 × 678** | 678 / 678 | 34 | none |

- Safari matches the simulator within 1px (`lvh` 617.65625 in the simulator),
  inside the existing ±2px signature tolerance.
- The web app viewport spans the whole cover screen, and the status rail
  overlays it. `toolbar-probe.html` measured only the top and bottom insets;
  the side insets are in the next section.

## Side safe-area insets

Three minimal pages, each with `viewport-fit=cover` and `shrink-to-fit=no`,
were opened in Safari and then added to the Home Screen on iOS 27.3:

| Page | `navigator.standalone` | `display-mode: standalone` | Viewport | Safe area (top, right, bottom, left) |
| --- | --- | --- | --- | --- |
| Safari tab (any page) | false | false | 382 × 580 | 0, 0, 0, 0 |
| A: no manifest, `black-translucent` status bar meta | true | false | 466 × 678 | 0, **84**, 34, 0 |
| B: manifest with `display: standalone` | true | true | 466 × 678 | 0, **84**, 34, 0 |
| C: manifest and the meta | true | true | 466 × 678 | 0, **84**, 34, 0 |

The web app reports the status rail as `safe-area-inset-right: 84px` with or
without a manifest. The status column is 174pt tall, so the drawer sheet and
its content use the full width, as the system cards do; the demo page pads by
the side insets.
`navigator.devicePosture` and `window.viewport.segments` are absent in all
contexts.

## Web app geometry by iOS version (outer display, portrait)

| Source | Viewport | Safe area (top, right, bottom, left) |
| --- | --- | --- |
| iOS 27.1 simulator, third party ([Floppy](https://github.com/dannyvfilms/Floppy/blob/main/docs/architecture/device-poses.md)) | 466 × 657 | 0, 84, 34, 0 |
| iOS 27.2 simulator (`../README.md`) | 382 × 678 | 0, 0, 34, 0 |
| iOS 27.3 physical, icon added on 27.3 (this folder) | 466 × 678 | 0, 84, 34, 0 |

The 27.2 simulator reserves the rail outside the viewport instead of reporting
it. The third-party row is not independently measured here.

## System card corners

The AirPods proximity card, measured from the screenshot with a white
threshold of 246. "Indent" is the distance of the card edge from its straight
side edge at `d` CSS px from the bottom or top edge.

- Gap to the left, right and bottom screen edges: 6.10px each. The demo's
  known 8px gap reads 8.13px with the same method, so the card gap is 6px.
- All four corners have the same shape (left and right, top and bottom):

| d | 0.5 | 1 | 2 | 3 | 5 | 8 | 12 | 16 | 20 | 25 | 30 | 40 | 50 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Bottom indent | 61.7 | 49.1 | 41.7 | 37.3 | 31.2 | 25.1 | 19.7 | 15.3 | 11.5 | 8.1 | 5.4 | 2.4 | 1.0 |
| Top indent | 61.0 | 48.8 | 41.5 | 36.9 | 30.5 | 24.7 | 19.7 | 14.9 | 11.5 | 8.1 | 5.4 | 2.4 | 1.0 |

The cover screen's outer-edge contour (`[69.066, 37.572, 17.402, 7.502]`)
offset 6px inward fits these points with 0.45px RMS error for d ≥ 2
(0.84px at 8px). The hinge side does not use a smaller corner. The rows below
2px are antialiasing.

The card template (`variant="card"`) uses this shape in web apps on the outer
display: four outer-edge corners 6px inside the screen. A simulator check of
that rendering measured a 6px gap and bottom indents of 41.3, 31.7, 19.7 and
11.7 at d = 2, 5, 12 and 20.

## Native app sheet corners (cover, portrait)

An App Store sheet on the same device, measured with the sheet colour `(242, 242, 247)`:

- Gap to the left, right and bottom screen edges: 8.13px each, so 8px.
- Bottom left (hinge side): indents 4.4, 3.1, 2.0 and 0.7 at d = 1, 2, 3 and 5,
  matching the 8px circular arc used for Safari's sheet.
- Bottom right: the outer-edge contour inset by 8px, as in Safari.
- Top corners (left and right identical):

| d | 2 | 3 | 5 | 8 | 12 | 16 | 20 | 25 | 30 | 40 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Indent | 30.2 | 26.4 | 21.2 | 16.1 | 11.5 | 7.8 | 5.4 | 3.4 | 2.0 | 0.7 |

The shared 43px top curve scaled to 48px fits with 0.29px RMS (43px: 2.68px).
The ordinary drawer in web apps on the outer display uses this native sheet
shape; Safari keeps 43px because its Duo top corners are not measured.

## System card on the inner display, landscape

The AirPods card over the demo web app (screenshot 2000 × 1407 px, 2.103 px per
CSS px):

- 400 × 400px, centred horizontally and vertically on the 951 × 669 panel.
- Close button and title as on the cover: close centre 42px from the top and
  right edges, `A` cap height 19px with its baseline 58.5px from the top.
- Corner indent at `d` px from the edge (top and bottom averaged):

| d | 2 | 3 | 5 | 8 | 12 | 16 | 20 | 25 | 30 | 40 | 50 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Indent | 38.5 | 35.2 | 29.7 | 24.5 | 18.3 | 14.5 | 10.7 | 7.6 | 5.0 | 1.9 | 0.95 |

The inner screen contour inset by 3px fits with 0.72px RMS (the cover contour
inset by 8px fits equally, 0.68px). `cardWidth="system"` uses the former. A
simulator check of the rendered card measured 40.7, 30.3, 18.3, 10.7, 5.0 and
2.0 at d = 2, 5, 12, 20, 30 and 40. The demo docks the card to the bottom
instead of centring it.

## Inner display, landscape (inferred from a screenshot)

The demo web app on the inner display in landscape fell back to the ordinary
drawer before this change. From that screenshot (2000 × 1407 px, 2.103 px per
CSS px), the page is 951 × 669 and its content is centred in 951 − 84px, so the
viewport spans the panel and the status rail is again a right safe-area inset.
The detector accepts the full-panel signatures 951 × 669, 669 × 951 and
678 × 466 by analogy with the measured cover portrait; only 466 × 678 and this
landscape screenshot are physical evidence.

## Not yet measured on the device

Web app viewports in outer landscape and on the inner display, system card
corners on the inner display, and the rendered drawer after this change.
