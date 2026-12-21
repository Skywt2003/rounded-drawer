# iphone-geometry

A dependency-free library for iPhone model inference, screen corners, and Safari viewport geometry.

## Usage

```sh
npm install iphone-geometry
```

```ts
import { detectEnvironment, subscribeEnvironment } from "iphone-geometry"

const env = detectEnvironment()
console.log(env.device.models, env.profile, env.mode)

const unsubscribe = subscribeEnvironment(console.log)
```

Call `unsubscribe()` to stop receiving updates.

## API

| Function | Description |
| --- | --- |
| `detectEnvironment(override?)` | Detect the current browser environment. |
| `subscribeEnvironment(listener, override?)` | Observe geometry changes. Returns an unsubscribe function. |
| `inferEnvironment(screen, metrics, override?)` | Infer geometry from supplied measurements without a DOM. |
| `inferIPhone(screenWithUserAgent)` | Infer iPhone models and radii. |
| `getScreenCornerProfile(device)` | Return a corner profile or `null`. |

The first three functions report an `IPhoneEnvironment` with these fields:

| Fields | Description |
| --- | --- |
| `device` | Candidate models, logical dimensions, DPR, and corner radii. |
| `profile`, `hasCornerData` | Matched left/right corner curves and availability. |
| `isSafari`, `iosMajorVersion`, `ios26OrAbove` | Browser and iOS detection. |
| `screenWidth`, `screenHeight`, `landscape` | Screen dimensions in the current orientation. |
| `mode` | `compact`, `bottom`, `top`, `standalone` (iPhone Duo Home Screen web app), `unknown`, or `not-applicable`. |
| `topInset`, `visibleBottom`, `largeViewportHeight`, `compactExpandedBottom` | Document and viewport geometry. |
| `toolbarWidth`, `toolbarSideInset` | Expanded Safari bar width and side inset. In Bottom mode these describe the address pill. Duo cover portrait and Split View insets are page-relative. Other measured insets are screen-relative. |
| `duoMode` | `cover-portrait`, `cover-landscape`, `inner-portrait`, `inner-landscape`, `inner-window`, or `null`. |
| `duoToolbarRail`, `duoMirroredCover` | Duo side rail geometry: the outer display, and the inner display in landscape Home Screen web apps. |

All dimensions are in CSS pixels. Model names are candidates inferred from screen size and DPR.

Additional exports: `isSafari`, `getMobileSafariMajorVersion`, `inferSafariToolbarMode`, `getSafariTopInset`, `getSafariDocumentTopInset`, `getSafariToolbarSideInset`, `inferDuoLayout`, and `screenCornerProfiles`.

## Supported iPhones

Model inference covers iPhones from the original generation through iPhone 18 Pro, Pro Max, Air, and Duo. Measured Safari geometry is available for the [supported devices](https://github.com/Skywt2003/rounded-drawer#supported-iphones).

## License

[MIT](LICENSE)
