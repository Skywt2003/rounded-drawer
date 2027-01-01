'use client';

import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react';
import { Drawer } from '@base-ui/react/drawer';
import { subscribeEnvironment, type IPhoneEnvironment } from 'iphone-geometry';
import { canRenderUnderToolbar } from './screen-alignment.js';

type DrawerEnvironment = IPhoneEnvironment & { underToolbar: boolean; documentScroll: boolean; coverRail: 'right' | null };
const EnvironmentContext = createContext<DrawerEnvironment | null>(null);

export interface RoundedDrawerProviderProps {
  children: ReactNode;
  /** Enable screen-aligned rendering on supported Safari and Home Screen web app layouts. */
  underToolbar?: boolean;
  /** Supply an externally observed environment, for example in a diagnostics page. */
  environment?: IPhoneEnvironment;
  /**
   * Keep under-toolbar rendering on pages that scroll the document itself.
   * The layer is anchored at the scroll offset when the drawer opens, so no
   * viewport-height scroll container is needed.
   */
  documentScroll?: boolean;
}

/** One provider per document. Screen alignment requires a root-level portal. */
export function RoundedDrawerProvider({ children, underToolbar = true, environment, documentScroll = false }: RoundedDrawerProviderProps) {
  const [observed, setObserved] = useState<IPhoneEnvironment | null>(null);
  useLayoutEffect(() => {
    if (environment) return;
    return subscribeEnvironment(setObserved);
  }, [environment]);

  const detected = environment ?? observed;
  // Only the outer display extends the sheet beneath Safari's side controls.
  // Vertical tabs on the inner display stay outside the drawer viewport.
  const env: DrawerEnvironment | null = detected && {
    ...detected,
    underToolbar: underToolbar && canRenderUnderToolbar(detected),
    documentScroll: documentScroll && underToolbar && canRenderUnderToolbar(detected),
    coverRail: detected.duoMode === 'cover-portrait' && detected.duoToolbarRail > 0 ? 'right' : null,
  };

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-rounded-drawer', '');
    return () => {
      root.removeAttribute('data-rounded-drawer');
      root.classList.remove('drawer-under-toolbar', 'drawer-document-scroll');
      root.removeAttribute('data-safari-toolbar-mode');
      root.removeAttribute('data-duo-mode');
      root.removeAttribute('data-duo-rail');
      for (const name of ['document-top', 'document-height', 'screen-bottom', 'screen-width', 'right-rail', 'visible-bottom', 'half-screen', 'toolbar-side-inset', 'compact-expanded-bottom']) {
        root.style.removeProperty('--rd-' + name);
      }
    };
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const aligned = env?.underToolbar ?? false;
    root.classList.toggle('drawer-under-toolbar', aligned);
    root.classList.toggle('drawer-document-scroll', aligned && !!env?.documentScroll);
    root.dataset.safariToolbarMode = env?.mode ?? 'unknown';
    if (env?.duoMode) root.dataset.duoMode = env.duoMode;
    else root.removeAttribute('data-duo-mode');
    if (aligned && env?.coverRail) root.dataset.duoRail = env.coverRail;
    else root.removeAttribute('data-duo-rail');
    root.style.setProperty('--rd-screen-bottom', aligned && env?.topInset != null ? (env.screenHeight - env.topInset) + 'px' : '100dvh');
    root.style.setProperty('--rd-screen-width', aligned && env ? env.screenWidth + 'px' : '100%');
    root.style.setProperty('--rd-right-rail', (aligned && env?.coverRail === 'right' ? env.duoToolbarRail : 0) + 'px');
    root.style.setProperty('--rd-visible-bottom', aligned && env?.visibleBottom != null ? env.visibleBottom + 'px' : '100dvh');
    root.style.setProperty('--rd-half-screen', aligned && env ? env.screenHeight / 2 + 'px' : '50dvh');
    if (aligned && env?.compactExpandedBottom != null) root.style.setProperty('--rd-compact-expanded-bottom', env.compactExpandedBottom + 'px');
    else root.style.removeProperty('--rd-compact-expanded-bottom');
    if (aligned && env?.toolbarSideInset != null) root.style.setProperty('--rd-toolbar-side-inset', env.toolbarSideInset + 'px');
    else root.style.removeProperty('--rd-toolbar-side-inset');
  }, [env]);

  return <EnvironmentContext.Provider value={env}><Drawer.Provider>{children}</Drawer.Provider></EnvironmentContext.Provider>;
}

export function useDrawerEnvironment() {
  return useContext(EnvironmentContext);
}
