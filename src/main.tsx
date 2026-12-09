import { useLayoutEffect, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { detectEnvironment } from './lib/detection.ts';
import { PreferenceTabs, usePreference, useTheme, type Theme } from './components/preferences.tsx';
import { messages, type Language } from './locales.ts';
import { DemoDrawer } from './components/demo-drawer.tsx';
import './styles.css';

function ThemeIcon({ kind }: { kind: Theme }) {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'system' ? <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></>
      : kind === 'light' ? <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/></>
      : <path d="M20.8 14.3A9 9 0 0 1 9.7 3.2 9 9 0 1 0 20.8 14.3Z"/>}
  </svg>;
}

function App() {
  const [theme, setTheme] = usePreference<Theme>('drawer-theme', ['system', 'light', 'dark'], 'system');
  const [lang, setLang] = usePreference<Language>('drawer-language', ['zh', 'en'], navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en');
  const [env, setEnv] = useState(detectEnvironment);
  useTheme(theme);
  const t = messages[lang];
  useEffect(() => {
    const root = document.documentElement;
    const pointer = () => root.classList.remove('keyboard-focus');
    const keyboard = (event: KeyboardEvent) => { if (['Tab', 'Enter', ' ', 'Escape', 'ArrowLeft', 'ArrowRight'].includes(event.key)) root.classList.add('keyboard-focus'); };
    addEventListener('pointerdown', pointer, { passive: true });
    addEventListener('keydown', keyboard);
    return () => { removeEventListener('pointerdown', pointer); removeEventListener('keydown', keyboard); };
  }, []);
  useLayoutEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  }, [lang]);
  useEffect(() => {
    const refresh = () => setEnv(detectEnvironment());
    refresh();
    addEventListener('resize', refresh);
    addEventListener('pageshow', refresh);
    screen.orientation?.addEventListener('change', refresh);
    visualViewport?.addEventListener('resize', refresh);
    visualViewport?.addEventListener('scroll', refresh);
    return () => {
      removeEventListener('resize', refresh);
      removeEventListener('pageshow', refresh);
      screen.orientation?.removeEventListener('change', refresh);
      visualViewport?.removeEventListener('resize', refresh);
      visualViewport?.removeEventListener('scroll', refresh);
    };
  }, []);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('drawer-under-toolbar', env.underToolbar);
    root.dataset.safariToolbarMode = env.mode;
    root.toggleAttribute('data-duo-left-rail', env.underToolbar && env.mirroredCover);
    root.style.setProperty('--screen-bottom', env.topInset !== null ? (env.screenHeight - env.topInset) + 'px' : '100dvh');
    root.style.setProperty('--screen-width', env.screenWidth !== null ? env.screenWidth + 'px' : '100%');
    root.style.setProperty('--left-rail', (env.mirroredCover ? env.toolbarRail : 0) + 'px');
    root.style.setProperty('--right-rail', (env.mirroredCover ? 0 : env.toolbarRail) + 'px');
    root.style.setProperty('--visible-bottom', env.underToolbar && env.visibleBottom !== null ? env.visibleBottom + 'px' : '100dvh');
    root.style.setProperty('--half-screen', env.underToolbar ? env.screenHeight / 2 + 'px' : '50dvh');
    if (env.toolbarSideInset !== null) root.style.setProperty('--toolbar-side-inset', env.toolbarSideInset + 'px');
    else root.style.removeProperty('--toolbar-side-inset');
  }, [env]);
  useLayoutEffect(() => {
    if (!env.underToolbar || !env.mirroredCover) return;
    // WebKit can scroll the RTL root to its negative overflow after rotation.
    // The independent content scroller does not need document-level x scroll.
    const alignOrigin = () => {
      if (Math.abs(window.scrollX) > 0.5) {
        window.scrollTo({left: 0, top: window.scrollY, behavior: 'instant'});
      }
    };
    alignOrigin();
    window.addEventListener('scroll', alignOrigin, {passive: true});
    visualViewport?.addEventListener('scroll', alignOrigin);
    return () => {
      window.removeEventListener('scroll', alignOrigin);
      visualViewport?.removeEventListener('scroll', alignOrigin);
    };
  }, [env.underToolbar, env.mirroredCover]);
  const boolean = (value: boolean) => <span className={value ? 'yes' : 'no'}>{value ? t.yes : t.no}</span>;
  const feedbackUrl = `mailto:me@skywt.net?subject=${encodeURIComponent(t.feedbackSubject)}&body=${encodeURIComponent(t.feedbackBody.replace(/\n/g, '\r\n'))}`;
  const supportHint = env.underToolbar ? null
    : !env.device.isIPhone ? t.iPhoneRequired
    : env.safari && !env.ios26OrAbove ? t.ios26Required
    : env.device.models.length === 0 ? <>{t.unknownModelPrefix}<a className="feedback-link" href={feedbackUrl}>{t.unknownModelFeedback}</a>{t.unknownModelSuffix}</>
    : env.safari ? t.layoutFallback : t.safariRequired;
  return <main>
    <header><h1>{t.title}</h1><p>{t.intro}</p></header>
    <section className="diagnostics" aria-label={t.diagnostics}>
      <h2>{t.diagnostics}</h2>
      <dl>
        <div><dt>{t.model}</dt><dd>{env.device.models.length ? env.device.models.join(' / ') : env.device.isIPhone ? t.unknownPhone : t.unsupported}</dd></div>
        <div><dt>{t.safari}</dt><dd>{boolean(env.safari)}</dd></div>
        <div><dt>{t.ios26}</dt><dd>{boolean(env.ios26OrAbove)}</dd></div>
        <div><dt>{t.mode}</dt><dd>{t[env.mode]}{env.duoToolbar && ' · ' + t[env.duoToolbar]}</dd></div>
        <div><dt>{t.enabled}</dt><dd>{boolean(env.underToolbar)}</dd></div>
      </dl>
      {supportHint && <p className="support-hint">{supportHint}</p>}
    </section>
    <DemoDrawer env={env} t={t} description={supportHint ?? t.physicalDetail}/>
    <footer className="settings">
      <a className="feedback-link footer-feedback" href={feedbackUrl}>{t.sendFeedback}</a>
      <PreferenceTabs label={t.theme} value={theme} onChange={setTheme} options={[[ 'system', <ThemeIcon kind="system"/>, t.system ], ['light', <ThemeIcon kind="light"/>, t.light], ['dark', <ThemeIcon kind="dark"/>, t.dark]]}/>
      <PreferenceTabs label={t.language} value={lang} onChange={setLang} options={[[ 'en', 'En', 'English' ], ['zh', '中', '中文']]}/>
    </footer>
  </main>;
}
const root = document.getElementById('root');
if (!root) throw new Error('Missing demo root element');
createRoot(root).render(<App/>);
