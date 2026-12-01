import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

async function readJson(path) {
  return JSON.parse(await readFile(new URL(path, root), 'utf8'));
}

test('public json manifest: agent.json describes the network and its capabilities', async () => {
  const manifest = await readJson('agent.json');

  assert.equal(typeof manifest.name, 'string');
  assert.equal(typeof manifest.description, 'string');
  assert.equal(typeof manifest.version, 'string');

  assert.ok(manifest.agents.length >= 2, 'the network has more than one agent');
  for (const agent of manifest.agents) {
    assert.equal(typeof agent.id, 'string');
    assert.equal(typeof agent.name, 'string');
    assert.equal(typeof agent.role, 'string');
    assert.ok(Array.isArray(agent.skills) && agent.skills.length > 0, `${agent.id} declares skills`);
  }

  assert.ok(manifest.specialists.length >= 1, 'the network names specialists it can call');
  for (const specialist of manifest.specialists) {
    assert.equal(typeof specialist.id, 'string');
    assert.equal(typeof specialist.name, 'string');
    assert.match(specialist.origin, /^https:\/\//, `${specialist.id} has a real origin`);
    assert.equal(typeof specialist.receipt, 'string');
  }
});

test('public json manifest: every specialist receipt the manifest names is served', async () => {
  const manifest = await readJson('agent.json');
  for (const specialist of manifest.specialists) {
    const receipt = await readJson(specialist.receipt);
    assert.equal(receipt.origin, specialist.origin);
    assert.equal(typeof receipt.answer, 'string');
    assert.equal(typeof receipt.timestamp, 'string');
  }
});
