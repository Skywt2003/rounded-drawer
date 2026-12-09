import { useEffect, useRef, useState } from 'react';
import type { Drawer } from '@base-ui/react/drawer';
import { RoundedDrawer } from 'rounded-drawer';
import type { ReactNode } from 'react';
import type { Messages } from '../locales.ts';

export function DemoDrawer({ t, description }: { t: Messages; description: ReactNode }) {
  const actions = useRef<Drawer.Root.Actions>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('record')) return;
    const timers: number[] = [];
    for (let i = 0; i < 3; i++) {
      timers.push(window.setTimeout(() => setOpen(true), 1800 + i * 3400));
      timers.push(window.setTimeout(() => actions.current?.close(), 3600 + i * 3400));
    }
    return () => timers.forEach(clearTimeout);
  }, []);
  return <RoundedDrawer title={t.drawer} triggerLabel={t.open} confirmLabel={t.confirm}
    closeLabel={t.close} open={open} onOpenChange={setOpen} actionsRef={actions} description={description}/>;
}
