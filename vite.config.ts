import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  resolve: { alias: [
    { find: /^iphone-geometry$/, replacement: resolve(import.meta.dirname, 'packages/iphone-geometry/src/index.ts') },
    { find: /^rounded-drawer$/, replacement: resolve(import.meta.dirname, 'packages/rounded-drawer/src/index.ts') },
    { find: /^rounded-drawer\/style\.css$/, replacement: resolve(import.meta.dirname, 'packages/rounded-drawer/src/style.css') },
  ] },
  server: { allowedHosts: ['drawer-test.dev.skywt'] },
  preview: { allowedHosts: ['drawer-test.dev.skywt'] },
  build: { rollupOptions: { input: Object.fromEntries(
    ['index', 'toolbar-probe'].map(name => [name, resolve(import.meta.dirname, name + '.html')])
  ) } },
});
