import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

async function readText(path) {
  return readFile(new URL(path, root), 'utf8');
}

test('interaction interface: the page offers an input, a button and a corridor of doors', async () => {
  const page = await readText('index.html');
  assert.match(page, /<form id="job-form"/);
  assert.match(page, /<input id="job-input"/);
  assert.match(page, /<button id="find-button"[^>]*>Find a specialist<\/button>/);
  assert.match(page, /<ul id="doors"/);
});

test('interaction interface: loading, error and success states exist in markup', async () => {
  const page = await readText('index.html');
  assert.match(page, /id="state-idle"/);
  assert.match(page, /id="state-loading"/);
  assert.match(page, /id="state-error"/);
  assert.match(page, /id="state-success"/);
  assert.match(page, /id="retry-button"/);
});

test('interaction interface: the engagement card shows origin, request, answer and timestamp', async () => {
  const page = await readText('index.html');
  assert.match(page, /id="card-origin"/);
  assert.match(page, /id="card-request"/);
  assert.match(page, /id="card-answer"/);
  assert.match(page, /id="card-timestamp"/);
  assert.match(page, /<time id="card-timestamp"/);
});

test('interaction interface: the page imports only loadNetwork and callAgent from the runtime', async () => {
  const app = await readText('app.js');
  assert.match(app, /import\s*\{\s*loadNetwork,\s*callAgent\s*\}\s*from\s*'\.\/runtime\.js'/);
  assert.doesNotMatch(app, /from\s*'\.\/runtime\.js'[^;]*\b(?!loadNetwork|callAgent)\w+/);
});
