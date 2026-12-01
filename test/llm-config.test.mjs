import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

async function readJson(path) {
  return JSON.parse(await readFile(new URL(path, root), 'utf8'));
}

test('llm config interface: the manifest declares an optional LLM configuration', async () => {
  const manifest = await readJson('agent.json');
  assert.ok(manifest.llmConfig, 'manifest declares llmConfig');
  assert.equal(manifest.llmConfig.optional, true);
  assert.ok(Array.isArray(manifest.llmConfig.fields));

  const names = manifest.llmConfig.fields.map((field) => field.name);
  assert.ok(names.includes('provider'));
  assert.ok(names.includes('apiKey'));

  const apiKey = manifest.llmConfig.fields.find((field) => field.name === 'apiKey');
  assert.equal(apiKey.type, 'password');
  assert.equal(apiKey.required, false);
});

test('llm config interface: the seeded demonstration runs without a key', async () => {
  const manifest = await readJson('agent.json');
  assert.match(manifest.llmConfig.note, /without any key/i);
  const page = await readFile(new URL('index.html', root), 'utf8');
  assert.match(page, /Nothing to configure/);
});
