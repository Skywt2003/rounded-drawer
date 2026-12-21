import { detectEnvironment } from 'iphone-geometry';

const viewportMeta = document.querySelector<HTMLMetaElement>('meta[name=viewport]');
const output = document.querySelector<HTMLPreElement>('#output');
const fitButton = document.querySelector<HTMLButtonElement>('#fit');
const lockButton = document.querySelector<HTMLButtonElement>('#lock');
if (!viewportMeta || !output || !fitButton || !lockButton) {
  throw new Error('Missing Safari toolbar probe controls');
}

const holder = document.createElement('div');
holder.style.cssText = 'position:absolute;top:0;left:0;width:0;height:0;overflow:hidden;pointer-events:none';
document.body.append(holder);

function measureHeight(height: string) {
  const probe = document.createElement('div');
  probe.className = 'probe';
  probe.style.height = height;
  holder.append(probe);
  return () => probe.getBoundingClientRect().height;
}

const measure = {
  svh: measureHeight('100svh'),
  lvh: measureHeight('100lvh'),
  dvh: measureHeight('100dvh'),
  vh: measureHeight('100vh'),
  safeTop: measureHeight('env(safe-area-inset-top, 9999px)'),
  safeBottom: measureHeight('env(safe-area-inset-bottom, 9999px)'),
  safeLeft: measureHeight('env(safe-area-inset-left, 9999px)'),
  safeRight: measureHeight('env(safe-area-inset-right, 9999px)'),
  maxTop: measureHeight('env(safe-area-max-inset-top, 9999px)'),
  maxBottom: measureHeight('env(safe-area-max-inset-bottom, 9999px)'),
};

const params = new URLSearchParams(location.search);
let cover = !params.has('nocover');
let locked = params.has('locked');

function safeInset(height: number) {
  return height === 9999 ? null : height;
}

const report = () => {
  const v = window.visualViewport;
  const svh = measure.svh();
  const lvh = measure.lvh();
  const env = detectEnvironment();
  const data = {
    cover, locked,
    standalone: navigator.standalone ?? null,
    orientation: screen.orientation?.type ?? null,
    screen: [screen.width, screen.height],
    dpr: devicePixelRatio,
    inner: [innerWidth, innerHeight],
    client: [document.documentElement.clientWidth, document.documentElement.clientHeight],
    visual: v ? [v.width, v.height] : null,
    offset: v ? [v.offsetLeft, v.offsetTop] : null,
    scale: v?.scale,
    scrollY,
    svh, lvh, dvh: measure.dvh(), vh: measure.vh(),
    safeTop: safeInset(measure.safeTop()), safeBottom: safeInset(measure.safeBottom()),
    safeLeft: safeInset(measure.safeLeft()), safeRight: safeInset(measure.safeRight()),
    maxTop: safeInset(measure.maxTop()), maxBottom: safeInset(measure.maxBottom()),
    toolbarDelta: lvh - svh,
    screenMinusSmall: screen.height - svh,
    detected: {duoMode: env.duoMode, mode: env.mode, topInset: env.topInset, duoToolbarRail: env.duoToolbarRail,
      screen: [env.screenWidth, env.screenHeight], profile: env.profile?.id ?? null},
  };
  output.textContent = JSON.stringify(data, null, 1).replace(/\[\s+([^\]]+)\]/g,
    (_, values: string) => '[' + values.replace(/\s+/g, ' ').trimEnd() + ']');
};

const apply = () => {
  viewportMeta.content = 'width=device-width,initial-scale=1,shrink-to-fit=no' + (cover ? ',viewport-fit=cover' : '');
  document.documentElement.style.overflow = locked ? 'hidden' : '';
  document.body.style.minHeight = locked ? '100dvh' : '240vh';
  report();
};

fitButton.addEventListener('click', () => { cover = !cover; apply(); });
lockButton.addEventListener('click', () => { locked = !locked; apply(); });
window.addEventListener('resize', report);
window.addEventListener('scroll', report);
window.visualViewport?.addEventListener('resize', report);
window.visualViewport?.addEventListener('scroll', report);
apply();
window.setInterval(report, 500);
