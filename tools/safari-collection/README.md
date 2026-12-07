# Sequential iOS 26.5 Safari collection

The independent research collector does not change the running demo's detection rules.
Device list: `devices.json` (31 iOS 26.5-supported iPhones). Runtime:
`com.apple.CoreSimulator.SimRuntime.iOS-26-5`, build 23F77.

## Lifecycle and disk safety

`controller.py` is run on the Linux project host with the Mac mini SSH key
loaded in the same shell. It starts one explicitly named research simulator,
calls `collect.py` on the Mac, copies the result directory back into
`evidence/all-iphone-26/<device-type>/`, verifies the completion manifest,
required JSON, PNG signatures, raw viewport records and pixel-verification
results, and only then runs `cleanup.py` against the exact research UDID.
The collector refuses to create another simulator if less than 8 GiB of disk is available. No existing simulator is shut down or deleted. The active UDID is recorded
in the temporary Mac directory. A failed collection retries the same device
once; if it still fails, the batch stops instead of creating another device.

The running service is `rounded-drawer-collection.service`. The local
`evidence/all-iphone-26/progress.json` and `collection.log` update during
collection. The aggregate files are regenerated after each completed and
deleted device. Do not start a second controller while one is active.

Temporary Mac path: `/tmp/rounded-drawer-collection`; AXe official release
v2.2.0 is unpacked at `/tmp/rounded-drawer-axe-2.2.0`. The loopback-only
Python server listens on port 4388 and serves an independent viewport probe
and an instrumented copy of the built React demo.

## Per-device evidence

- Native UIKit screen bounds, scale, native scale/bounds, four safe-area
  values, and a masked native screenshot.
- True layout labels from the normal **Settings → Apps → Safari → Tabs**
  interface, confirmed by screenshots and selected-control blue-pixel
  dominance before any viewport inference.
- Locked/expanded, scrollable/expanded, scrollable/observed-collapsed
  states for Compact, Bottom and Top. All raw probe samples are retained.
- Paired screenshots with magenta and index-coded green page markers.
  The image analyzer independently locates several markers; subtract
  their document coordinates (including body margin collapse) and account
  for visual viewport pageTop to calibrate the viewport's screen origin.
- Current Demo closed/open screenshots (open is an actual tap), observed
  mode/eligibility and SVG/DOM geometry. The calculated screen-relative
  Drawer bounds use the independently measured viewport origin; they are
  **not** a claim of optically measured bottom-edge gap through glass.
- Each model's completion and separate cleanup receipt.

The collapsed state is the observed state after repeated natural scrolling,
not necessarily equal to `100lvh`. For example the pilot Top sample
reported `lvh=874` but reached `dvh=768` with a visible compact top address
bar. Do not silently replace observed geometry with theoretical maximum.

`mask-probe.swift` reads each installed device type's framebuffer mask,
rasterizes its alpha contour at 6 samples per logical point and stores both
horizontal edge rows for left and right corners. It records missing mask
metadata rather than fabricating points (SE 2/3 show no declared mask).
`fit-masks.py` conservatively fits each side using the larger exclusion of
the opposite corners. Raw edge orientation and group assumptions remain
explicit. Native/viewport dimensions should be compared against the
expected model dimensions before using these fits.

## Outputs

- `screen-corner-samples.csv`, `screen-corner-profiles.json`: all installed
  device type masks.
- `devices.json`, `safari-viewport-samples.json`,
  `safari-screen-offsets.csv`, `drawer-validation.csv`: incrementally
  aggregated from verified and cleaned-up model folders only.
- Per-model screenshot, settings evidence, raw JSONL, SHA-256 list, and
  completion/cleanup receipts remain on the local project host.

These are simulator measurements. They do not establish physical iPhone
compositor FPS, touch latency, or actual haptic strength.
