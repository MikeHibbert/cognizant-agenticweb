import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

async function readJson(path) {
  return JSON.parse(await readFile(new URL(path, root), 'utf8'));
}

test('agent network interop: the network calls specialists at other origins', async () => {
  const manifest = await readJson('agent.json');
  assert.ok(manifest.specialists.length >= 1);
  for (const specialist of manifest.specialists) {
    assert.match(specialist.origin, /^https:\/\//);
    assert.notEqual(specialist.origin, 'self');
  }
  assert.ok(manifest.interop.consumes.length >= 1);
});

test('agent network interop: the site publishes its own agent so other origins can call it', async () => {
  const manifest = await readJson('agent.json');
  assert.equal(manifest.interop.publishes, 'agent.json');
  const provider = manifest.agents.find((agent) => agent.role === 'provider');
  assert.ok(provider, 'the network publishes a provider agent');
  assert.equal(provider.origin, 'self');
});

test('agent network interop: the page shows a real exchange with its origin and receipt', async () => {
  const page = await readFile(new URL('index.html', root), 'utf8');
  assert.match(page, /id="card-origin"/);
  assert.match(page, /id="card-receipt"/);
  assert.match(page, /class="receipt-link"/);

  const manifest = await readJson('agent.json');
  for (const specialist of manifest.specialists) {
    const receipt = await readJson(specialist.receipt);
    assert.equal(receipt.origin, specialist.origin);
    assert.equal(receipt.stamp, 'BOOKED');
  }
});
