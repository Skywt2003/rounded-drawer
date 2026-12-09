# rounded-drawer

A React drawer with a screen-aligned surface for supported iPhone Safari layouts, powered by Base UI, Motion and iphone-geometry.

```tsx
import { RoundedDrawer, RoundedDrawerProvider } from 'rounded-drawer'
import 'rounded-drawer/style.css'

export function Example() {
  return (
    <RoundedDrawerProvider>
      <RoundedDrawer title="Example" triggerLabel="Open" confirmLabel="Confirm">
        <div>Your content</div>
      </RoundedDrawer>
    </RoundedDrawerProvider>
  )
}
```

Use one provider per document. The provider automatically observes screen and browser geometry. For Safari toolbar overlap, set the viewport meta tag to `width=device-width, initial-scale=1, viewport-fit=cover`, keep the root document origin anchored, and use an independent viewport-height scroll container for page content. The demo provides an example. Set `underToolbar={false}` on the provider for a viewport-contained drawer on any page. Unknown or unsupported layouts also use that fallback. `canRenderUnderToolbar(environment)` is the pure eligibility check used by the provider.

Use `description` for accessible descriptive text, `children` for arbitrary content, and `open`/`onOpenChange` or `defaultOpen` for state. The built-in Confirm button dismisses the drawer. Customize colors with the `--rounded-drawer-background`, `--rounded-drawer-surface`, `--rounded-drawer-text`, `--rounded-drawer-close-surface` and `--rounded-drawer-accent` CSS custom properties.

The shadcn Registry distributes the same component source and CSS with iphone-geometry as an npm dependency. Import the installed local `index.ts` and `style.css` in place of the npm imports above.
