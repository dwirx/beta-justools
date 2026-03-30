import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('npm run lint completes without warnings or errors', () => {
  const result = spawnSync('npm', ['run', 'lint'], {
    cwd: new URL('..', import.meta.url),
    encoding: 'utf8',
  });
  const combinedOutput = `${result.stdout}\n${result.stderr}`;

  assert.equal(
    result.status,
    0,
    `expected lint to pass, got exit code ${result.status}\n${combinedOutput}`,
  );
  assert.doesNotMatch(
    combinedOutput,
    /\bwarning\b/i,
    `expected lint output to have no warnings\n${combinedOutput}`,
  );
});
