// Passive observer injected only into the temporary local production-build copy.
(() => {
  const run = new URLSearchParams(location.search).get('run');
  if (!run) return;
  let busy = false;
  async function capture() {
    const trigger = document.querySelector('.rd-open-button'), popup = document.querySelector('.rd-drawer');
    if (!trigger || busy) return;
    const root = document.documentElement;
    const rect = e => e?.getBoundingClientRect().toJSON() ?? null;
    const style = popup && getComputedStyle(popup);
    const path = popup?.querySelector('svg.rd-drawer-surface path');
    const data = {
      run, kind:'demo', timestamp:new Date().toISOString(),
      userAgent:navigator.userAgent, screen:{width:screen.width,height:screen.height}, dpr:devicePixelRatio,
      mode:root.dataset.safariToolbarMode??null, duoMode:root.dataset.duoMode??null, underToolbar:root.classList.contains('drawer-under-toolbar'),
      open:!!popup?.hasAttribute('data-open'), trigger:rect(trigger), close:rect(popup?.querySelector('.rd-close-button')),
      popup:rect(popup), visibility:style?.visibility??null, transform:style?.transform??null,
      path:path?.getAttribute('d')??null, diagnostics:Array.from(document.querySelectorAll('.diagnostics dl > div')).map(e=>e.innerText),
      visual:{width:visualViewport.width,height:visualViewport.height,pageTop:visualViewport.pageTop},
    };
    busy = true;
    try { await fetch('/sample',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),keepalive:true}); }
    catch {} finally { busy=false; }
  }
  setInterval(capture,250); capture();
})();
