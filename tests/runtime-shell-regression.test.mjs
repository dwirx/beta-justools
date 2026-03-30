import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('vite config exposes build metadata constants for runtime visibility', () => {
  const viteConfig = read('vite.config.ts');

  assert.match(viteConfig, /__APP_VERSION__/, 'vite config should inject app version metadata');
  assert.match(viteConfig, /__BUILD_TIME__/, 'vite config should inject build timestamp metadata');
});

test('main entry records update lifecycle and shows user-facing feedback', () => {
  const mainSource = read('src/main.tsx');

  assert.match(mainSource, /toast\(/, 'service worker lifecycle should show toast feedback');
  assert.match(mainSource, /trackRuntimeEvent/, 'service worker lifecycle should record diagnostics events');
});

test('app shell mounts a runtime debug panel and error boundary', () => {
  const appSource = read('src/App.tsx');

  assert.match(appSource, /RuntimeDebugPanel/, 'app shell should expose a runtime debug panel');
  assert.match(appSource, /AppErrorBoundary/, 'app shell should wrap routes with an error boundary');
});

test('html app wrapper tracks iframe loading and presents a fallback state', () => {
  const wrapperSource = read('src/pages/HtmlAppWrapper.tsx');

  assert.match(wrapperSource, /useState/, 'html app wrapper should track runtime loading state');
  assert.match(wrapperSource, /onLoad=/, 'html app wrapper should react when iframe loads');
  assert.match(wrapperSource, /setIframeFailed|iframeFailed/, 'html app wrapper should expose a visible failure state');
});
