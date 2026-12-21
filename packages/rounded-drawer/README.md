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

Use one provider per document. For under-toolbar rendering, set `viewport-fit=cover` in the viewport meta tag, keep the document unscrolled, and use an independent viewport-height scroll container and the default body portal. On iPhone Duo Home Screen web apps, also add `shrink-to-fit=no`: otherwise the inner display zooms out when the sheet extends beneath its side status rail, and the drawer stays within the viewport.

## API

All wrappers accept their corresponding Base UI props, including `render`, `className`, `style`, events, and refs where available.

| Component | Description |
| --- | --- |
| `RoundedDrawer` | Base UI Drawer.Root, including state, callbacks, modal behavior, snap points, swipe direction, and handles. |
| `RoundedDrawerTrigger` | Opens the drawer. Optional `haptics` uses a native switch on iPhone with the default renderer. |
| `RoundedDrawerContent` | Composes Portal, Overlay, Viewport and Popup. Accepts Popup props plus `portalProps`, `overlayProps`, `viewportProps`, and `showOverlay` (default: true). `variant="card"` applies the card template; `cardWidth` (`fill` or `system`) sets its width. |
| `RoundedDrawerHeader` | Optional header layout. |
| `RoundedDrawerTitle` | Accessible title. |
| `RoundedDrawerDescription` | Accessible description. |
| `RoundedDrawerBody` | Base UI Drawer.Content for scrollable content. |
| `RoundedDrawerFooter` | Optional toolbar-aligned area for custom actions. |
| `RoundedDrawerClose` | Dismisses the drawer. Optional `haptics` and `sideRail` for Duo. |
| `RoundedDrawerCardClose` | The card template's 28px corner close button with an xmark glyph (`aria-label` defaults to "Close"). Optional `haptics`. |

For custom composition, use `RoundedDrawerPortal` (`statusBarTint` defaults to true), `RoundedDrawerOverlay`, `RoundedDrawerViewport`, and `RoundedDrawerPopup` directly. Additional exports: `RoundedDrawerSwipeArea`, `RoundedDrawerIndent`, `RoundedDrawerIndentBackground`, `RoundedDrawerVirtualKeyboardProvider`, and `createRoundedDrawerHandle`.

`RoundedDrawerProvider` accepts `underToolbar` (default: true) and an optional `environment` from `iphone-geometry`. Use `canRenderUnderToolbar(environment)` to check eligibility.

Under-toolbar rendering and the fitted Motion spring apply to bottom drawers without snap points. Other directions and snap-point drawers use Base UI's viewport-contained interaction and CSS transitions.

Customize the surface with `--rounded-drawer-surface`, text with `--rounded-drawer-text`, the status bar tint with `--rounded-drawer-background`, and the scrim with `--rounded-drawer-scrim-opacity`.

## Card template

`variant="card"` follows the system cards on iPhone, such as the AirPods card, measured on an iPhone Duo cover display (iOS 27.3):

- Close button: a 28px circle centred 42px from the top and right edges, with an 11px xmark.
- Title: 28px bold, centred, with its baseline 60px from the top.
- Action: 48px high, 50px from the sides and 34px from the bottom, tinted with the accent.

```tsx
<RoundedDrawerContent variant="card">
  <RoundedDrawerHeader>
    <RoundedDrawerTitle>AirPods</RoundedDrawerTitle>
  </RoundedDrawerHeader>
  <RoundedDrawerCardClose />
  <RoundedDrawerDescription>Your content</RoundedDrawerDescription>
  <RoundedDrawerFooter>
    <RoundedDrawerClose className="rd-card-action">Done</RoundedDrawerClose>
  </RoundedDrawerFooter>
</RoundedDrawerContent>
```

`cardWidth` sets the card width: `fill` (default) spans the screen like the cover display's system cards; `system` uses the 400px system card width measured on the Duo inner display when the viewport is at least 600px wide, centred and docked to the bottom with the screen inset. That card is 400px tall and its four corners follow the measured floating card curve.

```tsx
<RoundedDrawerContent variant="card" cardWidth="system">…</RoundedDrawerContent>
```

Set the action colour with `--rounded-drawer-card-accent` (default: the accent) and the close button fill with `--rounded-drawer-card-fill`. The template sets layout only; the sheet shape still follows the detected screen.

## Supported iPhones

Safari on iOS 26 or later, including iPhone 11–17 families, iPhone 18 Pro and Pro Max (shared display profile), Air, SE (2nd and 3rd generation), and Duo, including Home Screen web apps (Split View rendering is imperfect).

## License

[MIT](LICENSE)
