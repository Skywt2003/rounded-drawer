import { useLayoutEffect, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { detectEnvironment, subscribeEnvironment } from 'iphone-geometry';
import { RoundedDrawerProvider, canRenderUnderToolbar, getDrawerBottomCornerSizes } from 'rounded-drawer';
import 'rounded-drawer/style.css';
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
  const top = new URLSearchParams(location.search).get('top');
  const override = top?.trim() ? Number(top) : NaN;
  const [env, setEnv] = useState(() => detectEnvironment(override));
  const isDuo = env.device.models.some(model => model.startsWith('iPhone Duo'));
  // Only treat a Mac UA as desktop mode after geometry has confirmed an iPhone.
  const desktopSite = env.device.isIPhone && env.isSafari && !env.isPWA
    ? navigator.userAgent.includes('Macintosh') : null;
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
  useEffect(() => subscribeEnvironment(setEnv, override), [override]);
  const model = isDuo ? 'iPhone Duo' : env.device.models.join(' / ') || (env.device.isIPhone ? t.unknownPhone : t.unsupported);
  const boolean = (value: boolean) => <span className={value ? 'yes' : 'no'}>{value ? t.yes : t.no}</span>;
  const repositoryUrl = 'https://github.com/Skywt2003/rounded-drawer';
  const feedbackUrl = `${repositoryUrl}/issues/new`;
  const underToolbar = canRenderUnderToolbar(env);
  const noBottomToolbar = env.isPWA || (env.duoMode !== null && env.mode !== 'bottom');
  const corners = env.profile && getDrawerBottomCornerSizes(env.profile, { environment: env, screenAligned: underToolbar });
  const cornerSize = (size: number) => `${Number(size.toFixed(3))}px`;
  const cornerText = !corners ? t['not-applicable'] : corners.left === corners.right
    ? cornerSize(corners.left) : [corners.left, corners.right].map(cornerSize).join(', ');
  const pageTop = underToolbar && !env.isPWA && !env.duoMode ? Math.max(0, env.topInset ?? 0) : 0;
  useLayoutEffect(() => {
    if (!pageTop) return;
    const root = document.documentElement;
    // A nonzero document scroll offset lets Safari reveal content in the top inset.
    root.style.setProperty('--demo-page-top', `${pageTop}px`);
    root.classList.add('demo-under-status-bar');
    const alignDocument = () => {
      if (Math.abs(window.scrollY - pageTop) > 0.5) {
        window.scrollTo({ left: window.scrollX, top: pageTop, behavior: 'instant' });
      }
    };
    alignDocument();
    window.addEventListener('scroll', alignDocument, { passive: true });
    return () => {
      window.removeEventListener('scroll', alignDocument);
      root.classList.remove('demo-under-status-bar');
      root.style.removeProperty('--demo-page-top');
      window.scrollTo({ left: window.scrollX, top: 0, behavior: 'instant' });
    };
  }, [pageTop]);
  const supportHint = underToolbar ? null
    : !env.device.isIPhone ? t.iPhoneRequired
    : env.isPWA ? t.standaloneHint
    : env.isSafari && !env.ios26OrAbove ? t.ios26Required
    : env.device.models.length === 0 ? <>{t.unknownModelPrefix}<a className="feedback-link" href={feedbackUrl}>{t.unknownModelFeedback}</a>{t.unknownModelSuffix}</>
    : env.isSafari ? t.layoutFallback : t.safariRequired;
  return <RoundedDrawerProvider environment={env}><main>
    <header><h1>{t.title}</h1><p>{t.intro}</p></header>
    <section className="diagnostics" aria-label={t.diagnostics}>
      <h2>{t.diagnostics}</h2>
      <dl>
        <div><dt>{t.model}</dt><dd>{model}</dd></div>
        <div><dt>{t.iosVersion}</dt><dd>{!env.device.isIPhone ? t['not-applicable'] : Number.isFinite(env.iosMajorVersion) ? env.iosMajorVersion : t.unknown}</dd></div>
        <div><dt>{t.pwa}</dt><dd>{boolean(env.isPWA)}</dd></div>
        <div><dt>{t.safari}</dt><dd>{boolean(env.isSafari)}</dd></div>
        <div><dt>{t.fontSize}</dt><dd>{env.systemFontSizeLevel === null ? t.unknown : t.fontLevel(env.systemFontSizeLevel)}</dd></div>
        <div><dt>{t.mode}</dt><dd>{t[env.mode]}</dd></div>
        <div><dt>{t.desktop}</dt><dd>{desktopSite === null ? t['not-applicable'] : boolean(desktopSite)}</dd></div>
        <div><dt>{t.duo}</dt><dd>{env.duoMode ? t[env.duoMode] : isDuo ? t.unknown : t.notDuo}</dd></div>
      </dl>
    </section>
    <section className="diagnostics" aria-label={t.results}>
      <h2>{t.results}</h2>
      <dl>
        <div><dt>{t.enabled}</dt><dd>{noBottomToolbar ? t.unnecessary : boolean(underToolbar)}</dd></div>
        <div><dt>{t.bottomCorners}</dt><dd>{cornerText}</dd></div>
      </dl>
      {supportHint && <p className="support-hint">{supportHint}</p>}
    </section>
    <DemoDrawer t={t} isIPhone={env.device.isIPhone} description={supportHint ?? (env.duoMode === 'split-view' ? t.splitDetail : t.physicalDetail)}/>
    <footer className="settings">
      <div className="footer-links">
        <a className="feedback-link" href={feedbackUrl}>{t.sendFeedback}</a>
        <a className="feedback-link" href={repositoryUrl}>{t.githubRepo}</a>
      </div>
      <PreferenceTabs label={t.theme} value={theme} onChange={setTheme} options={[[ 'system', <ThemeIcon kind="system"/>, t.system ], ['light', <ThemeIcon kind="light"/>, t.light], ['dark', <ThemeIcon kind="dark"/>, t.dark]]}/>
      <PreferenceTabs label={t.language} value={lang} onChange={setLang} options={[[ 'en', 'En', 'English' ], ['zh', '中', '中文']]}/>
    </footer>
  </main></RoundedDrawerProvider>;
}
const root = document.getElementById('root');
if (!root) throw new Error('Missing demo root element');

// Cancel Safari's pinch gesture across the demo, including the drawer portal.
const preventPinchZoom = (event: Event) => event.preventDefault();
document.addEventListener('gesturestart', preventPinchZoom, { capture: true, passive: false });
document.addEventListener('gesturechange', preventPinchZoom, { capture: true, passive: false });

createRoot(root).render(<App/>);
