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

For under-toolbar rendering, set `viewport-fit=cover` in the viewport meta tag, keep the document unscrolled, and use an independent viewport-height scroll container. On iPhone Duo Home Screen web apps, also add `shrink-to-fit=no`: otherwise the inner display zooms out when the sheet extends beneath its side status rail, and the drawer stays within the viewport.

For a layout like the system cards on iPhone (the AirPods card, for example), use `variant="card"` with `RoundedDrawerCardClose`; see the [card template](packages/rounded-drawer/README.md#card-template).

## API

- [RoundedDrawer and RoundedDrawerProvider](packages/rounded-drawer/README.md#api)
- [iPhone geometry detection and inference](packages/iphone-geometry/README.md#api)

## Supported iPhones

Under-toolbar rendering requires Safari on iOS 26 or later and a recognized layout.

- iPhone 11–17 families, including 16e and 17e
- iPhone 18 Pro and Pro Max
- iPhone Air
- iPhone SE (2nd and 3rd generation)
- iPhone Duo, including Home Screen web apps (Split View rendering is imperfect)

## Releases

Pushes to `main` run the tests, build both packages and the demo, and save the build outputs in GitHub Actions. The workflow deploys the demo to `drawer.skywt.net` and verifies that the domain serves the new build.

When both package versions match npm's `latest`, the workflow publishes unique prerelease versions under the `canary` tag. Install the preview with `npm install rounded-drawer@canary`. To publish a stable release, bump each package you intend to release in its `package.json` and push to `main`. Bump both when changing the drawer and the geometry it depends on.

For CI setup, register `Skywt2003/rounded-drawer` and `release.yml` as a trusted publisher on both npm packages, with `npm publish` allowed and the environment field empty. Set the repository Actions secret `CLOUDFLARE_API_TOKEN` to a deployment token with Workers Scripts Write on the SkyWT account and Zone Read and Workers Routes Write on the `skywt.net` zone.

## License

[MIT](LICENSE)
