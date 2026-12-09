'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Drawer } from '@base-ui/react/drawer';
import { drawerPath } from './drawer-geometry.js';
import { useDrawerMotion } from './use-drawer-motion.js';
import { useDrawerEnvironment } from './provider.js';

export interface RoundedDrawerProps {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  triggerLabel?: string;
  confirmLabel?: string;
  closeLabel?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  actionsRef?: RefObject<Drawer.Root.Actions | null>;
}

export function RoundedDrawer({
  title, description, children, triggerLabel = 'Open', confirmLabel = 'Confirm', closeLabel = 'Close',
  open: controlledOpen, defaultOpen = false, onOpenChange, actionsRef,
}: RoundedDrawerProps) {
  const env = useDrawerEnvironment();
  const [internalOpen, setOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;
  const openRef = useRef(open);
  const previousOpen = useRef(open);
  const closeRequested = useRef(false);
  openRef.current = open;
  const changeRef = useRef(onOpenChange);
  changeRef.current = onOpenChange;
  const controlledRef = useRef(controlledOpen !== undefined);
  controlledRef.current = controlledOpen !== undefined;
  const setDrawerOpen = useCallback((next: boolean) => {
    openRef.current = next;
    if (!controlledRef.current) setOpen(next);
    changeRef.current?.(next);
  }, []);
  const [useNativeSwitch, setUseNativeSwitch] = useState(false);
  useLayoutEffect(() => {
    setUseNativeSwitch(/iPhone|iPod/.test(navigator.userAgent));
  }, []);
  const railClose = !!env?.underToolbar && env.duoToolbarRail > 0 && !env.duoMirroredCover;
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open || !railClose) return;
    const closeInRail = (event: MouseEvent) => {
      const button = closeButton.current;
      if (!button || !event.isTrusted || event.clientX < window.innerWidth ||
          (event.target instanceof Node && button.contains(event.target))) return;
      // Safari paints into the rail and delivers the touch coordinates, but
      // hit testing may retarget the click to the document outside the viewport.
      const {left, top, width, height} = button.getBoundingClientRect();
      if (Math.hypot(event.clientX - (left + width / 2), event.clientY - (top + height / 2)) > width / 2) return;
      event.preventDefault();
      event.stopPropagation();
      button.click();
    };
    document.addEventListener('click', closeInRail, true);
    return () => document.removeEventListener('click', closeInRail, true);
  }, [open, railClose]);
  const popup = useRef<HTMLDivElement>(null);
  const [popupElement, setPopupElement] = useState<HTMLDivElement | null>(null);
  const internalActions = useRef<Drawer.Root.Actions>(null);
  const actions = actionsRef ?? internalActions;
  useLayoutEffect(() => {
    // A parent can close the controlled drawer directly, bypassing Base UI's
    // close event. Request the same lifecycle before its passive unmount
    // effect runs, so Motion still owns the spring's completion.
    if (previousOpen.current && !open && !closeRequested.current) {
      actions.current?.close();
    }
    previousOpen.current = open;
    closeRequested.current = false;
  }, [open, actions]);
  const registerPopup = useCallback((element: HTMLDivElement | null) => {
    popup.current = element;
    setPopupElement(element);
  }, []);
  useDrawerMotion(popupElement, open, openRef, setDrawerOpen, actions);
  const [shape, setShape] = useState({width: 0, height: 0, path: ''});
  useLayoutEffect(() => {
    const element = popup.current;
    if (!element) return;
    const refresh = () => {
      const width = element.offsetWidth, height = element.offsetHeight;
      const landscape = env?.landscape ?? false;
      setShape({width, height, path: drawerPath(width, height, env?.profile ?? { id: 'fallback', left: [0, 0, 0, 0], right: [0, 0, 0, 0] }, 8, landscape, env?.underToolbar ?? false)});
    };
    refresh();
    const observer = new ResizeObserver(refresh);
    observer.observe(element);
    return () => observer.disconnect();
  }, [env, open, popupElement]);
  return <Drawer.Root open={open} actionsRef={actions} onOpenChange={(next, details) => {
    if (!next) {
      details.preventUnmountOnClose();
      closeRequested.current = true;
      if (!openRef.current) return;
    }
    setDrawerOpen(next);
  }}>
    {useNativeSwitch ? (
      // The visible pill overlays a real native switch. A direct, trusted
      // touch reaches the input itself, allowing WebKit's native haptic tick.
      // Base UI still owns trigger registration, open/close and focus.
      <Drawer.Trigger nativeButton={false} aria-label={triggerLabel} render={props => (
        <span className="rd-open-button rd-open-switch rd-haptic-switch">
          <span aria-hidden="true">{triggerLabel}</span>
          <input {...props} type="checkbox" {...{switch: ""}} checked={open} onChange={() => {}}/>
        </span>
      )}/>
    ) : (
      <Drawer.Trigger className="rd-open-button" onClick={() => {
        if (!open && typeof navigator.vibrate === 'function') navigator.vibrate(10);
      }}>{triggerLabel}</Drawer.Trigger>
    )}
    <Drawer.Portal keepMounted className="rd-drawer-layer">
      <div className="rd-status-bar-tint" data-open={open ? "" : undefined} aria-hidden="true"/>
      <Drawer.Backdrop className="rd-scrim"/>
      <Drawer.Viewport className="rd-drawer-viewport">
        {/* Focus the container without scrolling the physical screen-aligned sheet into view. */}
        <Drawer.Popup className="rd-drawer" ref={registerPopup} initialFocus={popup}>
          <svg className="rd-drawer-surface" aria-hidden="true" viewBox={'0 0 '+shape.width+' '+shape.height} preserveAspectRatio="none"><path d={shape.path}/></svg>
          <div className="rd-drawer-header">
            <Drawer.Title className="rd-drawer-title">{title}</Drawer.Title>
            <Drawer.Close className={railClose ? 'rd-close-button rd-rail-close-button' : 'rd-close-button'} ref={closeButton} aria-label={closeLabel}>
              <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M2.5 2.5L17.5 17.5M17.5 2.5L2.5 17.5"/></svg>
            </Drawer.Close>
          </div>
          {description != null && <Drawer.Description className="rd-drawer-description">{description}</Drawer.Description>}
          {children}
          {useNativeSwitch ? (
            <Drawer.Close nativeButton={false} aria-label={confirmLabel} render={props => (
              <span className="rd-confirm-button rd-confirm-switch rd-haptic-switch">
                <span aria-hidden="true">{confirmLabel}</span>
                <input {...props} type="checkbox" {...{switch: ""}} checked={open} onChange={() => {}}/>
              </span>
            )}/>
          ) : (
            <Drawer.Close className="rd-confirm-button" onClick={() => {
              if (open && typeof navigator.vibrate === 'function') navigator.vibrate(10);
            }}>{confirmLabel}</Drawer.Close>
          )}
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>;
}
