import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

async function readText(path) {
  return readFile(new URL(path, root), 'utf8');
}

test('publicly accessible browser consistent: every page links the one stylesheet', async () => {
  const page = await readText('index.html');
  const links = page.match(/<link[^>]+rel="stylesheet"[^>]*>/g) || [];
  assert.equal(links.length, 1);
  assert.match(links[0], /href="styles\.css"/);
});

test('publicly accessible browser consistent: no remote font or CDN link in any file', async () => {
  const files = ['index.html', 'styles.css', 'app.js', 'runtime.js', 'agent.json'];
  for (const file of files) {
    const text = await readText(file);
    assert.doesNotMatch(text, /https?:\/\/(fonts|cdn|unpkg|jsdelivr)/i, `${file} has no remote font or CDN link`);
  }
});

test('publicly accessible browser consistent: the page runs as an ES module in a current browser', async () => {
  const page = await readText('index.html');
  assert.match(page, /<script type="module" src="app\.js"><\/script>/);
  const runtime = await readText('runtime.js');
  assert.match(runtime, /export\s+async\s+function\s+loadNetwork/);
  assert.match(runtime, /export\s+async\s+function\s+callAgent/);
});

test('publicly accessible browser consistent: reduced motion disables the door glow and card slide', async () => {
  const css = await readText('styles.css');
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(block, /\.door\s*\{[^}]*transition:\s*none/);
  assert.match(block, /\.engagement-card\s*\{[^}]*animation:\s*none/);
});
