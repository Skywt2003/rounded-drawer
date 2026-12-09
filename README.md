# Rounded Drawer

This drawer renders beneath the toolbar in iOS Safari, perfectly matching the iPhone’s screen corners at the bottom and mimicking the style of a native iOS sheet. Give it a try!

## Packages

This pnpm workspace contains two independently versioned packages:

- [iphone-geometry](packages/iphone-geometry/README.md) — iPhone model inference, screen corner data, Safari toolbar and viewport geometry.
- [rounded-drawer](packages/rounded-drawer/README.md) — React component, SVG shape, styles and gesture animation. It depends on iphone-geometry.

`pnpm build:packages` builds the npm distributions; `pnpm build` also builds the demo. The root [registry.json](registry.json) describes the shadcn installation using the same Drawer source and iphone-geometry as an npm dependency. Installation from public npm or GitHub requires publishing the packages/repository first.

## Supported iPhones

Requires iOS 26 or later and a recognized Safari tab bar layout.

- iPhone 11, 11 Pro, 11 Pro Max
- iPhone 12, 12 mini, 12 Pro, 12 Pro Max
- iPhone 13, 13 mini, 13 Pro, 13 Pro Max
- iPhone 14, 14 Plus, 14 Pro, 14 Pro Max
- iPhone 15, 15 Plus, 15 Pro, 15 Pro Max
- iPhone 16, 16 Plus, 16 Pro, 16 Pro Max, 16e
- iPhone 17, 17 Pro, 17 Pro Max, 17e
- iPhone 18 Pro, 18 Pro Max (shared screen profile; Pro Max not independently measured)
- iPhone Air
- iPhone Duo (iOS 27.1 or later; outer and inner display)
- iPhone SE (2nd and 3rd generation)

### iPhone Duo

The Safari adapter recognizes the outer and inner displays in both
orientations. It uses viewport width and small/large viewport heights because
Safari may keep reporting the previous panel's screen dimensions after a fold.
The outer display supports Safari's Bottom and Top settings. The surface
extends behind the side controls, with a 48px close control in the right rail
when present; the primary action stays within the viewport. The inner display
uses a top toolbar with either Safari setting. Its portrait and landscape
layouts are shared with their corresponding half-folded poses.

Measured on the iOS 27.2 iPhone Duo simulator with Safari's default feature
flags. Split View uses a viewport-contained drawer. Magnified pages and
unrecognized viewport geometry continue to use the regular fallback.
