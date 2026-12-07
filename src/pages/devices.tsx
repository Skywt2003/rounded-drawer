import { useEffect, useState } from 'react';
import type { Messages } from '../locales.ts';
import { deviceSlug } from '../lib/device-slug.ts';
import devices from '../../evidence/all-iphone-26/devices.json';
import cornerProfiles from '../../evidence/all-iphone-26/screen-corner-profiles.json';
import cornerSamplesUrl from '../../evidence/all-iphone-26/screen-corner-samples.csv?url&no-inline';

import measurementFiles from 'virtual:device-measurements';

const deviceIndex = devices.map(device => ({
  ...device, slug: deviceSlug(device.model.type),
})).sort((a, b) => a.model.name.localeCompare(b.model.name, 'en', { numeric: true }));

interface RawFileProps {
  name: string;
  url: string;
  t: Messages;
  initiallyOpen?: boolean;
  transform?: (text: string) => string;
}
function RawFile({ name, url, t, initiallyOpen = false, transform = value => value }: RawFileProps) {
  const [open, setOpen] = useState(initiallyOpen);
  const [content, setContent] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!open || content !== null) return;
    const controller = new AbortController();
    fetch(url, { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error(String(response.status));
      return response.text();
    }).then(value => setContent(transform(value))).catch(error => {
      if (error.name !== 'AbortError') setFailed(true);
    });
    return () => controller.abort();
  }, [open, url, content]);
  return <details className="data-file" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{name}</summary>
    {content !== null ? <pre><code>{content}</code></pre> : <p>{failed ? t.dataError : t.loading}</p>}
    {name.endsWith('.csv') ? <a href={url} download>{t.fullCsv}</a> : <a href={url} download>{t.download}</a>}
  </details>;
}

function DeviceDetails({ device, t }: { device: (typeof deviceIndex)[number]; t: Messages }) {
  const { model, native, runtime, build, simulatorDeleted } = device;
  const files = measurementFiles[model.type] ?? [];
  const fit = cornerProfiles.find(profile => profile.model === model.name);
  const json = files.filter(file => file.name.endsWith('.json'));
  const samples = files.filter(file => file.name.endsWith('.jsonl')).sort((a, b) => a.name.localeCompare(b.name));
  const images = files.filter(file => file.name.endsWith('.png')).sort((a, b) => a.name.localeCompare(b.name));
  return <>
    <h1>{model.name}</h1>
    <h2>{t.deviceInfo}</h2>
    <pre><code>{JSON.stringify({ model, native, runtime, build, simulatorDeleted }, null, 2)}</code></pre>
    <h2>{t.cornerData}</h2>
    <pre><code>{JSON.stringify(fit ?? null, null, 2)}</code></pre>
    <RawFile name="screen-corner-samples.csv" url={cornerSamplesUrl} t={t}
      transform={raw => {
        const [header, ...rows] = raw.trimEnd().split(/\r?\n/);
        return [header, ...rows.filter(row => row.startsWith(model.name + ','))].join('\n');
      }}/>
    <h2>{t.viewportData}</h2>
    {(['compact', 'bottom', 'top'] as const).map(mode => <section key={mode} className="device-mode">
      <h3>{t[mode]}</h3>
      {['settings', 'locked', 'expanded', 'collapsed', 'demo', 'drawer-pixels'].map(type => {
        const file = json.find(entry => entry.name === mode + '-' + type + '.json');
        return file && <RawFile key={file.name} {...file} t={t} initiallyOpen={type === 'locked'}/>;
      })}
    </section>)}
    <h2>{t.rawSamples}</h2>
    {samples.map(file => <RawFile key={file.name} {...file} t={t}/>)}
    <h2>{t.screenshots}</h2>
    <ul className="device-file-list">{images.map(file => <li key={file.name}><a href={file.url} target="_blank" rel="noreferrer">{file.name}</a></li>)}</ul>
  </>;
}

export default function DevicesPage({ t, path }: { t: Messages; path: string }) {
  const slug = path.split('/').filter(Boolean)[1];
  const device = slug && deviceIndex.find(item => item.slug === slug);
  useEffect(() => {
    document.title = device ? device.model.name + ' · Rounded Drawer' : t.devices + ' · Rounded Drawer';
  }, [device, t]);
  return <main className="devices-page">
    <nav className="devices-nav"><a href="/">{t.backDemo}</a>{slug && <a href="/devices">{t.devices}</a>}</nav>
    {slug ? (device ? <DeviceDetails device={device} t={t}/> : <h1>{t.deviceNotFound}</h1>) : <>
      <h1>{t.devices}</h1>
      <p>{t.deviceIntro} ({deviceIndex.length})</p>
      <ul className="device-list">{deviceIndex.map(({ model, slug, native }) =>
        <li key={slug}><a href={'/devices/' + slug}><span>{model.name}</span><span className="device-resolution">{native.logicalWidth} × {native.logicalHeight} · @{native.scale}x</span></a></li>
      )}</ul>
    </>}
  </main>;
}
