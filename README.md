# Rounded Drawer

The most perfect drawer component for iPhone Safari. Try it out here: [drawer.skywt.net](https://drawer.skywt.net).

A React drawer that renders beneath the Safari toolbar and matches the iPhone’s screen corners.

## Packages

- [iphone-geometry](packages/iphone-geometry) — iPhone model inference, screen corners, and Safari viewport geometry.
- [rounded-drawer](packages/rounded-drawer) — the React drawer component, powered by Base UI and Motion.

## Usage

### shadcn Registry

```sh
pnpm dlx shadcn@latest add Skywt2003/rounded-drawer/rounded-drawer
```

Import the component and stylesheet from your installed UI directory, for example:

```tsx
import { RoundedDrawer, RoundedDrawerProvider, RoundedDrawerTrigger, RoundedDrawerContent, RoundedDrawerTitle } from "@/components/ui/rounded-drawer"
import "@/components/ui/rounded-drawer/style.css"
```

### npm

```sh
npm install rounded-drawer
```

```tsx
import { RoundedDrawer, RoundedDrawerProvider, RoundedDrawerTrigger, RoundedDrawerContent, RoundedDrawerTitle } from "rounded-drawer"
import "rounded-drawer/style.css"
```

Both installation methods use the same component API:

```tsx
<RoundedDrawerProvider>
  <RoundedDrawer>
    <RoundedDrawerTrigger>Open</RoundedDrawerTrigger>
    <RoundedDrawerContent>
      <RoundedDrawerTitle>Example</RoundedDrawerTitle>
      Your content
    </RoundedDrawerContent>
  </RoundedDrawer>
</RoundedDrawerProvider>
```

For under-toolbar rendering, set `viewport-fit=cover` in the viewport meta tag. Native document scrolling is supported by default. If your document stays at the origin and content scrolls in a separate container, you can use `<RoundedDrawerProvider documentScroll={false}>`.

## API

- [RoundedDrawer and RoundedDrawerProvider](packages/rounded-drawer/README.md#api)
- [iPhone geometry detection and inference](packages/iphone-geometry/README.md#api)

## Supported iPhones

Screen alignment supports recognized Safari layouts and portrait Home Screen web apps on iOS 26 or later.

- iPhone 11–17 families, including 16e and 17e
- iPhone 18 Pro and Pro Max
- iPhone Air
- iPhone SE (2nd and 3rd generation)
- iPhone Duo (Split View rendering is imperfect)

## Changelog

### 0.3.0

- Drawers now open at the current scroll position on pages that use native document scrolling and still extend beneath supported Safari toolbars. Thanks to [@Innei](https://github.com/Innei) for [#5](https://github.com/Skywt2003/rounded-drawer/pull/5)!
- `RoundedDrawerProvider` enables `documentScroll` by default. Set `documentScroll={false}` to keep the previous positioning when using a separate scroll container.

### 0.2.1

- Keep drawers aligned when Safari’s expanded sidebar is resized on the iPhone Duo inner display in landscape.

### 0.2.0

- Align drawers with screen corners in portrait Home Screen web apps.
- Keep drawers clear of vertical tabs and expanded sidebars on iPhone Duo.
- Read Duo screen state from `duoMode` and Safari layout from `mode`. Replace `inner-window` with `split-view`.
- Expose Dynamic Type levels and drawer corner sizes.

### 0.1.2

- Detect supported iPhones when Safari requests a desktop site.
- Enable native haptic controls in desktop-site mode.

### 0.1.1

- `iphone-geometry` now measures the address bar in Safari’s Bottom layout.
- `rounded-drawer` uses an 8px curve at the iPhone Duo hinge.

### 0.1.0

- Introduce iPhone screen profiles and Safari layout detection.
- Add composable React drawers with screen-aligned corners and spring gestures.

## License

[MIT](LICENSE)
