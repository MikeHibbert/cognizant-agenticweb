import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

async function readJson(path) {
  return JSON.parse(await readFile(new URL(path, root), 'utf8'));
}

async function readText(path) {
  return readFile(new URL(path, root), 'utf8');
}

test('stage one conformance: the site contains the files the submission requirements name', async () => {
  const manifest = await readJson('agent.json');
  assert.equal(typeof manifest.name, 'string');
  assert.ok(Array.isArray(manifest.agents), 'manifest describes an agent network');
  assert.ok(Array.isArray(manifest.specialists), 'manifest describes the specialists the network calls');
  assert.equal(manifest.runtime, 'runtime.js');
  assert.equal(manifest.interface, 'index.html');

  const runtime = await readText('runtime.js');
  assert.match(runtime, /export\s+async\s+function\s+loadNetwork/);
  assert.match(runtime, /export\s+async\s+function\s+callAgent/);

  const page = await readText('index.html');
  assert.match(page, /<link rel="stylesheet" href="styles\.css">/);
  assert.match(page, /id="job-input"/);
  assert.match(page, /id="doors"/);
});

test('stage one conformance: the manifest is publicly accessible as a .json file', async () => {
  const manifest = await readJson('agent.json');
  assert.equal(typeof manifest.description, 'string');
  assert.ok(manifest.description.length > 0);
  assert.ok(manifest.interop, 'manifest states how the network interoperates');
  assert.ok(Array.isArray(manifest.interop.consumes));
  assert.equal(manifest.interop.publishes, 'agent.json');
});
