# rounded-drawer

A React drawer that renders beneath the Safari toolbar and matches the iPhone’s screen corners.

## Usage

```sh
npm install rounded-drawer
```

```tsx
import { RoundedDrawer, RoundedDrawerProvider } from "rounded-drawer"
import "rounded-drawer/style.css"

export function Example() {
  return (
    <RoundedDrawerProvider>
      <RoundedDrawer title="Example">Your content</RoundedDrawer>
    </RoundedDrawerProvider>
  )
}
```

Use one provider per document. For under-toolbar rendering, set `viewport-fit=cover` in the viewport meta tag, keep the document unscrolled, and use an independent viewport-height scroll container.

## API

### RoundedDrawer

| Prop | Description |
| --- | --- |
| `title` | Drawer title. |
| `description`, `children` | Accessible description and content. |
| `triggerLabel`, `confirmLabel`, `closeLabel` | Button labels. Default to Open, Confirm, and Close. |
| `open`, `defaultOpen`, `onOpenChange` | Controlled or uncontrolled state. |
| `actionsRef` | Base UI Drawer actions. |

### RoundedDrawerProvider

| Prop | Description |
| --- | --- |
| `children` | Drawer components and page content. |
| `underToolbar` | Enable under-toolbar rendering (default: `true`). |
| `environment` | Optional geometry from `iphone-geometry`. |

Use `canRenderUnderToolbar(environment)` to check rendering eligibility.

Customize colors with `--rounded-drawer-background`, `--rounded-drawer-surface`, `--rounded-drawer-text`, `--rounded-drawer-close-surface`, and `--rounded-drawer-accent`.

## Supported iPhones

Safari on iOS 26 or later, including iPhone 11–17 families, iPhone 18 Pro and Pro Max (shared display profile), Air, SE (2nd and 3rd generation), and Duo (outer and inner displays, measured on iOS 27.2).

Duo Split View renders beneath the bottom address bar within the page width. Both bottom corners follow the measured divider-side window curve. Unknown layouts use a viewport-contained drawer.

## License

[MIT](LICENSE)
