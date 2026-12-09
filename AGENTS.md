# AGENTS.md

## Development

- React, strict TypeScript, Base UI, Vite and pnpm. Use Node.js 22.18+ on the 22.x line or Node.js 24+ with pnpm 10. Do not introduce dependencies or frameworks without discussing the intended direction with the user.
- Run `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm test` and `pnpm build` as appropriate. `pnpm dev` serves the demo on port 4345.
- Preserve the internal demo URL `http://drawer-test.dev.skywt/` and `/toolbar-probe.html?locked`. The simulator uses HTTP because it does not trust the lab CA. `?record` runs three automatic open/close cycles; `?top=…` overrides the top inset only for eligible layouts.
- `src/main.tsx`, `src/locales.ts`, `src/styles.css` and `src/components/` implement the demo. Device and Safari geometry is dependency-free in `packages/iphone-geometry/src/`; Drawer components, geometry, animation and CSS live in `packages/rounded-drawer/src/`. Tests are in `tests/`; raw measurements in `evidence/`; acquisition and analysis tools in `tools/`.
- The user generally works in Chinese. Keep English and Chinese copy synchronized, use spaces between Chinese and Latin text, and preserve localStorage-backed language and theme preferences.

## Rendering and detection

- Enable under-toolbar rendering only when the inferred iPhone profile has corner data, the browser is Safari on inferred iOS 26+, and the Safari layout is recognized (Compact, Bottom or Top on supported ordinary portrait iPhones, or the measured Duo outer/inner layouts). Safari freezes the OS token; use its `Version/` token for iOS 26+ inference. Dimensions and DPR identify candidate models, not unique devices. Display Zoom and emulation can make matching unreliable.
- See `packages/iphone-geometry/src/` for device and Safari detection, toolbar dimensions and screen corner profiles, and `packages/rounded-drawer/src/drawer-geometry.ts` for the SVG sheet contour. Layout inference uses measured small/large viewport heights, 1× scale and matching width. Duo uses its measured outer and inner viewport signatures instead of requiring the viewport to span the screen; its outer display supports Bottom and Top, and the inner display uses a top toolbar. Keep the viewport-contained fallback for Split View and unknown geometry.
- Preserve absolute root-document placement and the independent inner scroller for eligible Safari; fixed positioning may trigger solid color extension instead of rendering the actual sheet beneath the toolbar. Surface bottom is `screen.height - topInset - 8px`. The bottom SVG corners follow measured screen contours; the top corners use a shared 43px continuous curve. The ordinary fallback uses that same curve on all four corners.
- The Confirm button stays above the visible toolbar/safe-area boundary, with zero extra gap; ordinary fallback has 24px side and bottom margins. Bottom mode extends the sheet upward by its extra toolbar height to match the exposed Compact height. Top origin interpolation between expanded and collapsed positions is approximate.
- Base UI manages drawer interaction, focus and dismissal. Preserve the directly tapped transparent native `<input type="checkbox" switch>` on iPhone for haptics on Open and Confirm; synthetic events cannot establish native haptics. Preserve the measured unit-mass 400/42 spring in Motion, carry signed swipe-release velocity into the spring, and preserve the 12px fixed status bar tint strip using `background-clip: text` (a WebKit heuristic).

## Measurements and verification

- `evidence/all-iphone-26/` contains 31 iOS 26.5 simulator models and 279 viewport states. `safari-screen-offsets.csv`, `safari-viewport-samples.json` and per-device raw records are the reference for toolbar classification. Regression tests replay these samples. The iPhone 18 Pro iOS 27 simulator also verified all three layouts. Shared-screen-profile matches such as iPhone 18 Pro Max are inference unless independently measured.
- Native screen corner measurements use CoreSimulator framebuffer-mask alpha contours; the fitted curves and inset analysis are in `evidence/screen-corner-*.{csv,txt}`. Native sheet measurements are in `evidence/native-sheet-*`. Use `tools/native/` and `tools/analysis/` for reproduction.
- `tools/safari-collection/README.md` documents the batch collector. Run only one research simulator at a time, verify and copy all data before deleting that simulator, and preserve unrelated simulators. The collector requires at least 8 GiB of free disk space.
- Mac mini SSH uses the keychain-managed key: initialize with `eval "$(keychain --noask --eval ~/.ssh/id_ed25519)"` in the same shell.
- Separate simulator evidence, physical-device evidence and inference. A physical iPhone 12 mini Compact sample supports the 50px top offset; the corrected rendering and physical haptics, frame cadence and gesture latency still need real-device verification. Do not claim true zero latency without frame/gesture evidence.
