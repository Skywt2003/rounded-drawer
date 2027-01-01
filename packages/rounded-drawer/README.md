# rounded-drawer

A React drawer that renders beneath the Safari toolbar and matches the iPhone’s screen corners.

## Usage

```sh
npm install rounded-drawer
```

```tsx
import {
  RoundedDrawer, RoundedDrawerProvider, RoundedDrawerTrigger,
  RoundedDrawerContent, RoundedDrawerHeader, RoundedDrawerTitle,
  RoundedDrawerDescription, RoundedDrawerFooter, RoundedDrawerClose,
} from "rounded-drawer"
import "rounded-drawer/style.css"

export function Example() {
  return (
    <RoundedDrawerProvider>
      <RoundedDrawer>
        <RoundedDrawerTrigger>Open</RoundedDrawerTrigger>
        <RoundedDrawerContent>
          <RoundedDrawerHeader>
            <RoundedDrawerTitle>Example</RoundedDrawerTitle>
            <RoundedDrawerDescription>Your content</RoundedDrawerDescription>
          </RoundedDrawerHeader>
          <RoundedDrawerFooter>
            <RoundedDrawerClose>Done</RoundedDrawerClose>
          </RoundedDrawerFooter>
        </RoundedDrawerContent>
      </RoundedDrawer>
    </RoundedDrawerProvider>
  )
}
```

Use one provider per document. For under-toolbar rendering, set `viewport-fit=cover` in the viewport meta tag and use the default body portal.

By default, screen-aligned drawers follow the document scroll offset. The scrim covers the document and the drawer blocks background panning while open. No separate scroll container is required.

If the document stays at the origin and content scrolls inside a separate container, set `documentScroll={false}` on `RoundedDrawerProvider` to use the original positioning and fixed status bar tint. The `statusBarTint` option has no effect while document scroll anchoring is active.

## API

All wrappers accept their corresponding Base UI props, including `render`, `className`, `style`, events, and refs where available.

| Component | Description |
| --- | --- |
| `RoundedDrawer` | Base UI Drawer.Root, including state, callbacks, modal behavior, snap points, swipe direction, and handles. |
| `RoundedDrawerTrigger` | Opens the drawer. Optional `haptics` uses a native switch on iPhone with the default renderer. |
| `RoundedDrawerContent` | Composes Portal, Overlay, Viewport and Popup. Accepts Popup props plus `portalProps`, `overlayProps`, `viewportProps`, and `showOverlay` (default: true). |
| `RoundedDrawerHeader` | Optional header layout. |
| `RoundedDrawerTitle` | Accessible title. |
| `RoundedDrawerDescription` | Accessible description. |
| `RoundedDrawerBody` | Base UI Drawer.Content for scrollable content. |
| `RoundedDrawerFooter` | Optional toolbar-aligned area for custom actions. |
| `RoundedDrawerClose` | Dismisses the drawer. Optional `haptics` and `sideRail` for Duo. |

For custom composition, use `RoundedDrawerPortal` (`statusBarTint` defaults to true), `RoundedDrawerOverlay`, `RoundedDrawerViewport`, and `RoundedDrawerPopup` directly. Additional exports: `RoundedDrawerSwipeArea`, `RoundedDrawerIndent`, `RoundedDrawerIndentBackground`, `RoundedDrawerVirtualKeyboardProvider`, and `createRoundedDrawerHandle`.

`RoundedDrawerProvider` accepts `underToolbar` (default: true), `documentScroll` (default: true) and an optional `environment` from `iphone-geometry`. Use `canRenderUnderToolbar(environment)` to check eligibility.

Under-toolbar rendering and the fitted Motion spring apply to bottom drawers without snap points. Other directions and snap-point drawers use Base UI's viewport-contained interaction and CSS transitions.

Customize the surface with `--rounded-drawer-surface`, text with `--rounded-drawer-text`, the status bar tint with `--rounded-drawer-background`, and the scrim with `--rounded-drawer-scrim-opacity`.

## Supported iPhones

Safari on iOS 26 or later, including iPhone 11–17 families, iPhone 18 Pro and Pro Max (shared display profile), Air, SE (2nd and 3rd generation), and Duo (Split View rendering is imperfect).

Portrait Home Screen web apps with a recognized iPhone Safari viewport use the same `underToolbar` option. The sheet follows the screen corners and the footer respects the bottom safe area. Use `viewport-fit=cover` for edge-to-edge rendering.

On the iPhone Duo cover, screen alignment applies only in portrait. Landscape Safari and Home Screen apps use the standard viewport drawer with 43px corners. Inner display landscape and Split View keep their existing alignment. On the full-width standalone cover, drawer content and controls use the usual margins without additional safe-area padding. The camera cutout can overlap the footer in landscape.

## Changelog

### 0.3.0

- Drawers now open at the current scroll position on pages that use native document scrolling and still extend beneath supported Safari toolbars. Thanks to [@Innei](https://github.com/Innei) for [#5](https://github.com/Skywt2003/rounded-drawer/pull/5)!
- `RoundedDrawerProvider` enables `documentScroll` by default. Set `documentScroll={false}` to keep the previous positioning when using a separate scroll container.

### 0.2.1

- Keep the drawer aligned as the expanded Safari sidebar changes width on the iPhone Duo inner display in landscape.

### 0.2.0

- Align portrait Home Screen drawers with the screen, including the full-width Duo cover.
- Keep drawers clear of Duo vertical tabs and expanded sidebars.
- Use the standard viewport drawer on the Duo cover in landscape.
- Export `getDrawerBottomCornerSizes` for custom layouts and diagnostics.

### 0.1.2

- Support Safari’s Request Desktop Website mode on recognized iPhones.
- Enable native haptic controls in that mode.

### 0.1.1

- Match the 8px hinge corner on the iPhone Duo cover.
- Account for the hinge position when the cover rotates.

### 0.1.0

- Introduce composable React drawers with swipe gestures and spring transitions.
- Match iPhone screen corners and position actions above Safari’s toolbar.

## License

[MIT](LICENSE)
