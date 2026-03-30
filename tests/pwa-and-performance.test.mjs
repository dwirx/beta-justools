import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('service worker registration is centralized in main entry only', () => {
  const mainSource = read('src/main.tsx');
  const promptSource = read('src/components/PWAUpdatePrompt.tsx');

  assert.match(mainSource, /registerSW\(/, 'main entry should register the service worker');
  assert.doesNotMatch(
    promptSource,
    /useRegisterSW|updateServiceWorker/,
    'update prompt should not register or control the service worker directly',
  );
});

test('vite pwa config is set to activate updates immediately', () => {
  const viteConfig = read('vite.config.ts');

  assert.match(viteConfig, /registerType:\s*'autoUpdate'/, 'PWA should auto-update instead of waiting for a prompt');
  assert.match(viteConfig, /skipWaiting:\s*true/, 'PWA should skip waiting for older worker shutdown');
  assert.match(viteConfig, /clientsClaim:\s*true/, 'PWA should claim existing clients after activation');
  assert.match(viteConfig, /cleanupOutdatedCaches:\s*true/, 'PWA should clean stale caches after updates');
});

test('homepage uses the adaptive virtualized grid for larger registries', () => {
  const indexSource = read('src/pages/Index.tsx');

  assert.match(indexSource, /VirtualGrid/, 'homepage should import the adaptive grid');
  assert.match(indexSource, /<VirtualGrid[\s\S]*items=\{filteredItems\}/, 'homepage should render items through VirtualGrid');
});
