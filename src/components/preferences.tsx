import { useLayoutEffect, useState, type ReactNode } from 'react';
import { Tabs } from '@base-ui/react/tabs';
export type Theme = 'system' | 'light' | 'dark';

export function usePreference<T extends string>(key: string, choices: readonly T[], fallback: T) {
  const [value, setValue] = useState<T>(() => {
    try { const stored = localStorage.getItem(key); return choices.find(choice => choice === stored) ?? fallback; }
    catch { return fallback; }
  });
  function update(next: T) {
    setValue(next);
    try { localStorage.setItem(key, next); } catch {}
  }
  return [value, update] as const;
}

export function useTheme(theme: Theme) {
  useLayoutEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    function update() { document.documentElement.dataset.theme = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme; }
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [theme]);
}
interface PreferenceTabsProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly [value: T, text: ReactNode, accessibleLabel: string][];
}

export function PreferenceTabs<T extends string>({ label, value, onChange, options }: PreferenceTabsProps<T>) {
  return <Tabs.Root value={value} onValueChange={next => {
    const option = options.find(([key]) => key === next);
    if (option) onChange(option[0]);
  }} className="preference">
    <Tabs.List aria-label={label} className="tabs-list">
      {options.map(([key, text, accessibleLabel]) => <Tabs.Tab key={key} value={key} aria-label={accessibleLabel} title={accessibleLabel} className="tab">{text}</Tabs.Tab>)}
    </Tabs.List>
  </Tabs.Root>;
}
