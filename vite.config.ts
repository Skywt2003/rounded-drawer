import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  server: { allowedHosts: ['drawer-test.dev.skywt'] },
  preview: { allowedHosts: ['drawer-test.dev.skywt'] },
  build: { rollupOptions: { input: Object.fromEntries(
    ['index', 'toolbar-probe'].map(name => [name, resolve(import.meta.dirname, name + '.html')])
  ) } },
});
