import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('package.json declares three for semesta bare module imports', () => {
  const packageJson = JSON.parse(read('package.json'));

  assert.equal(
    packageJson.dependencies?.three,
    '^0.160.0',
    'three should be installed so Vite can resolve semesta imports during development',
  );
});

test('semesta scene includes low-end performance guards', () => {
  const source = read('public/justhtml/semesta.html');

  assert.match(source, /document\.addEventListener\('visibilitychange'/, 'semesta should pause rendering when the tab is hidden');
  assert.match(source, /Math\.min\(window\.devicePixelRatio,\s*1\.5\)/, 'semesta should clamp device pixel ratio more aggressively');
});
