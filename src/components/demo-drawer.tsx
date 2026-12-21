import { useEffect, useRef, useState } from 'react';
import type { Drawer } from '@base-ui/react/drawer';
import { RoundedDrawer, RoundedDrawerTrigger, RoundedDrawerContent, RoundedDrawerHeader,
  RoundedDrawerTitle, RoundedDrawerDescription, RoundedDrawerClose, RoundedDrawerFooter, RoundedDrawerCardClose } from 'rounded-drawer';
import type { ReactNode } from 'react';
import type { Messages } from '../locales.ts';
import { renderHapticButton } from './haptic-button.tsx';

export function DemoDrawer({ t, description, isIPhone }: { t: Messages; description: ReactNode; isIPhone: boolean }) {
  const actions = useRef<Drawer.Root.Actions>(null);
  const [open, setOpen] = useState(false);
  const hapticRender = isIPhone || /iPhone|iPod/.test(navigator.userAgent) ? renderHapticButton : undefined;
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('record')) return;
    const timers: number[] = [];
    for (let i = 0; i < 3; i++) {
      timers.push(window.setTimeout(() => setOpen(true), 1800 + i * 3400));
      timers.push(window.setTimeout(() => actions.current?.close(), 3600 + i * 3400));
    }
    return () => timers.forEach(clearTimeout);
  }, []);
  return <RoundedDrawer open={open} onOpenChange={setOpen} actionsRef={actions}>
    <RoundedDrawerTrigger className="rd-open-button" render={hapticRender} haptics={!hapticRender} aria-label={t.open}>{t.open}</RoundedDrawerTrigger>
    <RoundedDrawerContent>
      <RoundedDrawerHeader className="rd-demo-header">
        <RoundedDrawerTitle className="rd-demo-title">{t.drawer}</RoundedDrawerTitle>
        <RoundedDrawerClose className="rd-close-button" sideRail aria-label={t.close}>
          <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
            <path d="M2.5 2.5L17.5 17.5M17.5 2.5L2.5 17.5"/>
          </svg>
        </RoundedDrawerClose>
      </RoundedDrawerHeader>
      <RoundedDrawerDescription>{description}</RoundedDrawerDescription>
      <RoundedDrawerFooter>
        <RoundedDrawerClose className="rd-confirm-button" render={hapticRender} haptics={!hapticRender} aria-label={t.confirm}>{t.confirm}</RoundedDrawerClose>
      </RoundedDrawerFooter>
    </RoundedDrawerContent>
  </RoundedDrawer>;
}

/** The card template, modelled on the system cards (for example AirPods) on iPhone. */
export function DemoCardDrawer({ t, isIPhone, cardWidth = 'fill' }: { t: Messages; isIPhone: boolean; cardWidth?: 'fill' | 'system' }) {
  const label = cardWidth === 'system' ? t.openSystemCard : t.openCard;
  const hapticRender = isIPhone || /iPhone|iPod/.test(navigator.userAgent) ? renderHapticButton : undefined;
  return <RoundedDrawer>
    <RoundedDrawerTrigger className="rd-open-button" render={hapticRender} haptics={!hapticRender} aria-label={label}>{label}</RoundedDrawerTrigger>
    <RoundedDrawerContent variant="card" cardWidth={cardWidth}>
      <RoundedDrawerHeader>
        <RoundedDrawerTitle>{t.cardTitle}</RoundedDrawerTitle>
      </RoundedDrawerHeader>
      <RoundedDrawerCardClose aria-label={t.close}/>
      <RoundedDrawerDescription className="demo-card-body">{t.cardBody}</RoundedDrawerDescription>
      <RoundedDrawerFooter>
        <RoundedDrawerClose className="rd-card-action" render={hapticRender} haptics={!hapticRender} aria-label={t.cardAction}>{t.cardAction}</RoundedDrawerClose>
      </RoundedDrawerFooter>
    </RoundedDrawerContent>
  </RoundedDrawer>;
}
