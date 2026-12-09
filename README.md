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

For under-toolbar rendering, set `viewport-fit=cover` in the viewport meta tag, keep the document unscrolled, and use an independent viewport-height scroll container.

## API

- [RoundedDrawer and RoundedDrawerProvider](packages/rounded-drawer/README.md#api)
- [iPhone geometry detection and inference](packages/iphone-geometry/README.md#api)

## Supported iPhones

Under-toolbar rendering requires Safari on iOS 26 or later and a recognized layout.

- iPhone 11–17 families, including 16e and 17e
- iPhone 18 Pro and Pro Max
- iPhone Air
- iPhone SE (2nd and 3rd generation)
- iPhone Duo (Split View rendering is imperfect)

## License

[MIT](LICENSE)
