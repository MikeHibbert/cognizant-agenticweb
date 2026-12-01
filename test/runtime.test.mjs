import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

async function readJson(path) {
  return JSON.parse(await readFile(new URL(path, root), 'utf8'));
}

function installFetch() {
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const path = String(url).replace(/^\.\//, '');
    try {
      const body = await readFile(new URL(path, root), 'utf8');
      return {
        ok: true,
        status: 200,
        json: async () => JSON.parse(body)
      };
    } catch (error) {
      return {
        ok: false,
        status: 404,
        json: async () => { throw error; }
      };
    }
  };
  return () => { globalThis.fetch = original; };
}

test('browser runtime: runtime.js exports exactly loadNetwork and callAgent', async () => {
  const runtime = await import(new URL('runtime.js', root));
  const names = Object.keys(runtime).sort();
  assert.deepEqual(names, ['callAgent', 'loadNetwork']);
  assert.equal(typeof runtime.loadNetwork, 'function');
  assert.equal(typeof runtime.callAgent, 'function');
});

test('browser runtime: loadNetwork reads the manifest and callAgent returns the exchange', async () => {
  const restore = installFetch();
  try {
    const runtime = await import(new URL('runtime.js', root));
    const network = await runtime.loadNetwork('agent.json');
    assert.ok(Array.isArray(network.specialists));

    const specialist = network.specialists[0];
    const exchange = await runtime.callAgent(specialist, 'I need my invoices chased');
    assert.equal(exchange.origin, specialist.origin);
    assert.equal(exchange.request, 'I need my invoices chased');
    assert.equal(typeof exchange.answer, 'string');
    assert.ok(exchange.answer.length > 0);
    assert.equal(typeof exchange.timestamp, 'string');
    assert.equal(exchange.receipt, specialist.receipt);
  } finally {
    restore();
  }
});

test('browser runtime: callAgent refuses an empty request', async () => {
  const runtime = await import(new URL('runtime.js', root));
  const manifest = await readJson('agent.json');
  await assert.rejects(() => runtime.callAgent(manifest.specialists[0], '   '));
});
