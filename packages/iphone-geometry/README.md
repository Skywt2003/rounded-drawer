# iphone-geometry

Dependency-free iPhone model inference, measured screen corner profiles and Safari viewport/toolbar geometry.

```ts
import { detectEnvironment, subscribeEnvironment } from 'iphone-geometry'

const environment = detectEnvironment()
console.log(environment.device.models, environment.isSafari, environment.profile, environment.mode)
console.log(environment.toolbarSideInset, environment.toolbarWidth)
console.log(environment.screenWidth, environment.screenHeight, environment.duoMode)

const unsubscribe = subscribeEnvironment(next => console.log(next))
unsubscribe()
```

`toolbarSideInset` and `toolbarWidth` describe the entire expanded Safari toolbar in CSS pixels for measured ordinary portrait layouts. They remain stable as the toolbar collapses. They are null when the symmetric width is unknown, including Duo layouts; `duoToolbarRail` separately reports the measured Duo outer side rail.

`mode` is the Safari toolbar mode for both ordinary iPhones and Duo. `duoMode` separately describes the inferred Duo display layout, or is null. `screenWidth` and `screenHeight` report the screen dimensions in the current orientation; Duo viewport signatures can correct stale values reported during a fold transition.

`inferIPhone` and `inferEnvironment` accept supplied screen/viewport measurements and work without a DOM. The browser APIs `detectEnvironment` and `subscribeEnvironment` must run on the client. Model names are candidates inferred from logical dimensions and DPR; Display Zoom and emulation can affect the result. A non-null `topInset` indicates a recognized Safari document origin. A non-null `profile` contains a matched corner curve (including a zero curve for square screens), and `hasCornerData` reports whether that curve is available. The UI consumer decides whether to render under the toolbar.
