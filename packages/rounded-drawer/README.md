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

Use one provider per document. For under-toolbar rendering, set `viewport-fit=cover` in the viewport meta tag, keep the document unscrolled, and use an independent viewport-height scroll container and the default body portal.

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

`RoundedDrawerProvider` accepts `underToolbar` (default: true) and an optional `environment` from `iphone-geometry`. Use `canRenderUnderToolbar(environment)` to check eligibility.

Under-toolbar rendering and the fitted Motion spring apply to bottom drawers without snap points. Other directions and snap-point drawers use Base UI's viewport-contained interaction and CSS transitions.

Customize the surface with `--rounded-drawer-surface`, text with `--rounded-drawer-text`, the status bar tint with `--rounded-drawer-background`, and the scrim with `--rounded-drawer-scrim-opacity`.

## Supported iPhones

Safari on iOS 26 or later, including iPhone 11–17 families, iPhone 18 Pro and Pro Max (shared display profile), Air, SE (2nd and 3rd generation), and Duo (Split View rendering is imperfect).

## License

[MIT](LICENSE)
