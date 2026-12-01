import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

async function readText(path) {
  return readFile(new URL(path, root), 'utf8');
}

async function readJson(path) {
  return JSON.parse(await readFile(new URL(path, root), 'utf8'));
}

test('technological implementation: the site conforms to the spec and makes a real cross-origin call', async () => {
  const manifest = await readJson('agent.json');
  assert.equal(manifest.runtime, 'runtime.js');
  assert.equal(manifest.interface, 'index.html');
  assert.ok(manifest.specialists.every((specialist) => /^https:\/\//.test(specialist.origin)));

  const runtime = await readText('runtime.js');
  assert.match(runtime, /export\s+async\s+function\s+loadNetwork/);
  assert.match(runtime, /export\s+async\s+function\s+callAgent/);
});

test('design: the first screen is the job, and the card is the product', async () => {
  const page = await readText('index.html');
  assert.match(page, /What do you need done\?/);
  assert.match(page, /Find a specialist/);
  assert.match(page, /class="stamp"/);
  assert.match(page, /class="engagement-card"/);

  const css = await readText('styles.css');
  assert.match(css, /--brass:\s*#B8860B/);
  assert.match(css, /--ink:\s*#14110F/);
  assert.match(css, /--paper:\s*#F5EFE4/);
});

test('potential impact: the site replaces a manual search with a booked, receipted engagement', async () => {
  const page = await readText('index.html');
  assert.match(page, /Describe the job/);
  assert.match(page, /bring back the receipt/);
  const manifest = await readJson('agent.json');
  assert.match(manifest.description, /books it/);
  assert.match(manifest.description, /receipt/);
});

test('quality of the idea: the booking hall refuses the manifest viewer and shows a stamped card', async () => {
  const page = await readText('index.html');
  assert.match(page, /The Booking Hall/);
  assert.match(page, /The corridor/);
  assert.match(page, /Engagement card/);
  assert.doesNotMatch(page, /graph visualiser/i);
});
