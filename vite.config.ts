import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'node:path';
import { cpSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { deviceSlug } from './src/lib/device-slug.ts';

const evidenceRoot = 'evidence/all-iphone-26';
const devices = JSON.parse(readFileSync(resolve(import.meta.dirname, evidenceRoot, 'devices.json'), 'utf8')) as { model: { type: string } }[];
const isMeasurementFile = (name: string) =>
  /^(?:compact|bottom|top)-(?:locked|expanded|collapsed|settings|demo|drawer-pixels)\.json$/.test(name) ||
  name.endsWith('.jsonl') || name.endsWith('.png');

function deviceData(): Plugin {
  let development = false;
  const files = Object.fromEntries(devices.map(({ model }) => [
    model.type, readdirSync(resolve(import.meta.dirname, evidenceRoot, model.type)).filter(isMeasurementFile),
  ]));
  return {
    name: 'device-data',
    configResolved(config) { development = config.command === 'serve'; },
    resolveId(id) { if (id === 'virtual:device-measurements') return '\0' + id; },
    load(id) {
      if (id !== '\0virtual:device-measurements') return;
      const base = development ? '/' + evidenceRoot : '/device-data';
      const manifest = Object.fromEntries(Object.entries(files).map(([type, names]) => [
        type, names.map(name => ({ name, url: [base, encodeURIComponent(type), encodeURIComponent(name)].join('/') })),
      ]));
      return 'export default ' + JSON.stringify(manifest);
    },
    closeBundle() {
      if (development) return;
      for (const [type, names] of Object.entries(files)) {
        mkdirSync('dist/device-data/' + type, { recursive: true });
        for (const name of names) cpSync(evidenceRoot + '/' + type + '/' + name, 'dist/device-data/' + type + '/' + name);
      }
      for (const route of ['devices', ...devices.map(({ model }) => 'devices/' + deviceSlug(model.type))]) {
        mkdirSync('dist/' + route, { recursive: true });
        cpSync('dist/index.html', 'dist/' + route + '/index.html');
      }
    },
  };
}

export default defineConfig({
  plugins: [deviceData()],
  server: { allowedHosts: ['drawer-test.dev.skywt'] },
  preview: { allowedHosts: ['drawer-test.dev.skywt'] },
  build: { rollupOptions: { input: Object.fromEntries(
    ['index', 'toolbar-probe'].map(name => [name, resolve(import.meta.dirname, name + '.html')])
  ) } },
});
