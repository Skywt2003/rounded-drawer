import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Drawer } from '@base-ui/react/drawer';
import { drawerPath } from '../lib/drawer-geometry.ts';
import { springEasing } from '../lib/drawer-spring.ts';
import type { inferEnvironment } from '../lib/detection.ts';
import type { Messages } from '../locales.ts';

declare module 'react' {
  interface InputHTMLAttributes<T> {
    switch?: string;
  }
}
const popupStyle: CSSProperties & { '--spring-easing': string } = { '--spring-easing': springEasing };

export function DemoDrawer({ env, t, description }: { env: ReturnType<typeof inferEnvironment>; t: Messages; description: ReactNode }) {
  const [open, setOpen] = useState(false);
  const useNativeSwitch = /iPhone|iPod/.test(navigator.userAgent);
  const popup = useRef<HTMLDivElement>(null);
  const [shape, setShape] = useState({width: 0, height: 0, path: ''});
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('drawer-open', open);
  }, [open]);
  useLayoutEffect(() => {
    const element = popup.current;
    if (!element) return;
    const refresh = () => {
      const width = element.offsetWidth, height = element.offsetHeight;
      setShape({width, height, path: drawerPath(width, height, env.profile, 8, screen.width > screen.height, env.underToolbar)});
    };
    refresh();
    const observer = new ResizeObserver(refresh);
    observer.observe(element);
    return () => observer.disconnect();
  }, [env, open]);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('record')) return;
    const timers: number[] = [];
    for (let i = 0; i < 3; i++) {
      timers.push(window.setTimeout(() => setOpen(true), 1800 + i * 3400));
      timers.push(window.setTimeout(() => setOpen(false), 3600 + i * 3400));
    }
    return () => timers.forEach(clearTimeout);
  }, []);
  return <Drawer.Root open={open} onOpenChange={setOpen}>
    {useNativeSwitch ? (
      // The visible pill overlays a real native switch. A direct, trusted
      // touch reaches the input itself, allowing WebKit's native haptic tick.
      // Base UI still owns trigger registration, open/close and focus.
      <Drawer.Trigger nativeButton={false} aria-label={t.open} render={props => (
        <label className="open-button open-switch haptic-switch">
          <span aria-hidden="true">{t.open}</span>
          <input {...props} type="checkbox" switch="" checked={open} onChange={() => {}}/>
        </label>
      )}/>
    ) : (
      <Drawer.Trigger className="open-button" onClick={() => {
        if (!open && typeof navigator.vibrate === 'function') navigator.vibrate(10);
      }}>{t.open}</Drawer.Trigger>
    )}
    <Drawer.Portal keepMounted className="drawer-layer">
      <div className="status-bar-tint" aria-hidden="true"/>
      <Drawer.Backdrop className="scrim"/>
      <Drawer.Viewport className="drawer-viewport">
        {/* Focus the container without scrolling the physical screen-aligned sheet into view. */}
        <Drawer.Popup className="drawer" ref={popup} initialFocus={popup} style={popupStyle}>
          <svg className="drawer-surface" aria-hidden="true" viewBox={'0 0 '+shape.width+' '+shape.height} preserveAspectRatio="none"><path d={shape.path}/></svg>
          <div className="drawer-header">
            <Drawer.Title className="drawer-title">{t.drawer}</Drawer.Title>
            <Drawer.Close className="close-button" aria-label={t.close}>
              <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M2.5 2.5L17.5 17.5M17.5 2.5L2.5 17.5"/></svg>
            </Drawer.Close>
          </div>
          <Drawer.Description className="drawer-description">{description}</Drawer.Description>
          {useNativeSwitch ? (
            <Drawer.Close nativeButton={false} aria-label={t.confirm} render={props => (
              <label className="confirm-button confirm-switch haptic-switch">
                <span aria-hidden="true">{t.confirm}</span>
                <input {...props} type="checkbox" switch="" checked={open} onChange={() => {}}/>
              </label>
            )}/>
          ) : (
            <Drawer.Close className="confirm-button" onClick={() => {
              if (open && typeof navigator.vibrate === 'function') navigator.vibrate(10);
            }}>{t.confirm}</Drawer.Close>
          )}
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>;
}
