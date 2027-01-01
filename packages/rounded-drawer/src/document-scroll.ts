import { useLayoutEffect } from 'react';

/**
 * Screen alignment with native document scrolling.
 *
 * The aligned layer stays absolutely positioned in the root document, so
 * Safari still paints it beneath its toolbar, but it is anchored at the
 * current scroll offset instead of the document origin. Nothing is fixed:
 * WebKit's edge sampling only looks at fixed and sticky boxes, so the bars
 * keep their translucent edge effect. The scrim spans the whole document
 * height, which also dims the page Safari shows under the status bar.
 *
 * The document is never moved, so closing keeps the scroll position.
 */
export function useDocumentScrollAnchor(enabled: boolean, open: boolean, screenBottom: number | null) {
  useLayoutEffect(() => {
    if (!enabled || !open) return;
    const root = document.documentElement;
    const anchor = () => {
      const top = window.scrollY;
      root.style.setProperty('--rd-document-top', top + 'px');
      const bottom = top + (screenBottom ?? window.innerHeight);
      root.style.setProperty('--rd-document-height', Math.max(root.scrollHeight, bottom) + 'px');
    };
    anchor();

    // Base UI's scroll lock does not hold on iOS while the toolbar is
    // collapsed. Cancel page panning outside the sheet; re-anchor if the
    // document scrolls anyway, for example to reveal a focused input.
    const pan = (event: TouchEvent) => {
      if (event.target instanceof Element && event.target.closest('.rd-drawer')) return;
      if (event.cancelable) event.preventDefault();
    };
    document.addEventListener('touchmove', pan, { passive: false });
    window.addEventListener('scroll', anchor, { passive: true });

    // WebKit reads only background-color for the under-page color (status
    // bar fade, overscroll). A same-color gradient keeps the painted canvas
    // unchanged so the page is not dimmed twice.
    const previous = { color: root.style.backgroundColor, image: root.style.backgroundImage };
    const transparent = (color: string) => color === 'transparent' || color === 'rgba(0, 0, 0, 0)';
    const htmlColor = getComputedStyle(root).backgroundColor;
    const base = transparent(htmlColor) ? getComputedStyle(document.body).backgroundColor : htmlColor;
    if (!transparent(base)) {
      root.style.backgroundColor = `color-mix(in srgb, black calc(var(--rd-document-scrim-opacity, .32) * 100%), ${base})`;
      root.style.backgroundImage = `linear-gradient(${base}, ${base})`;
    }
    return () => {
      document.removeEventListener('touchmove', pan);
      window.removeEventListener('scroll', anchor);
      root.style.backgroundColor = previous.color;
      root.style.backgroundImage = previous.image;
    };
  }, [enabled, open, screenBottom]);
}
