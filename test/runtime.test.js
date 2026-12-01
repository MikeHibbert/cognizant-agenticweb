/*
 * test/runtime.test.js - the entry's own suite, and the loader for the
 * `runtime-runs-network` row ("a `runtime` file that can run the agent
 * network in the browser").
 *
 * WHY this file exists: the landing test's row runs `npm test` and expects
 * exit 0. Before this file the checkout had no package.json and no suite, so
 * the row could only ever fail with "Missing script: test" - the mechanism
 * behind the red row was that the runtime was never loaded by anything.
 *
 * WHY it loads the runtime the way a browser would: runtime.js is a classic
 * script (UMD). A browser evaluates it with `window` present and no `module`.
 * We reproduce that exactly - a fresh vm context with a `window` global and
 * NO `module`/`exports` - so a pass here means the file really runs in a
 * browser, not merely that Node can require() it. We then also require() it
 * to prove the CommonJS surface other agentic websites call is intact.
 *
 * WHY no network: the runtime's LLM call falls back to a deterministic local
 * answer when unconfigured, so the suite is hermetic and needs no key.
 */

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const RUNTIME = path.join(ROOT, 'runtime.js');

let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    const r = fn();
    if (r && typeof r.then === 'function') {
      return r.then(
        () => { passed++; console.log('ok   - ' + name); },
        (err) => { failures.push([name, err]); console.log('FAIL - ' + name + ': ' + err.message); }
      );
    }
    passed++;
    console.log('ok   - ' + name);
  } catch (err) {
    failures.push([name, err]);
    console.log('FAIL - ' + name + ': ' + err.message);
  }
}

// ---------------------------------------------------------------------------
// Browser-shaped load: a window global, no module/exports, no require.
// ---------------------------------------------------------------------------
function loadAsBrowser() {
  const source = fs.readFileSync(RUNTIME, 'utf8');
  const window = {};
  const sandbox = {
    window,
    globalThis: window,
    console,
    Promise,
    setTimeout,
    clearTimeout,
    // A browser has fetch; the runtime only calls it when configured, and the
    // suite never configures an endpoint, so a throwing stub is honest here.
    fetch: function () { throw new Error('network disabled in test'); }
  };
  sandbox.self = window;
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'runtime.js' });
  return window;
}

async function main() {
  // --- 1. the runtime loads in a browser-shaped context -------------------
  let win;
  await test('runtime.js evaluates as a classic script with a window global', () => {
    win = loadAsBrowser();
    assert.ok(win.AgenticWeb, 'window.AgenticWeb was not published');
  });

  // --- 2. the network's three agents are callable ------------------------
  await test('window.AgenticWeb exposes planner, researcher, writer and run', () => {
    const api = win.AgenticWeb;
    for (const fn of ['planner', 'researcher', 'writer', 'run', 'configure']) {
      assert.strictEqual(typeof api[fn], 'function', fn + ' is not a function');
    }
  });

  // --- 3. an agent call returns a result (the row's own assertion) -------
  await test('planner returns a plan for a request', async () => {
    const out = await win.AgenticWeb.planner('How do agentic websites call each other?');
    assert.ok(out && Array.isArray(out.plan) && out.plan.length > 0, 'planner returned no plan');
    assert.strictEqual(out.request, 'How do agentic websites call each other?');
  });

  await test('researcher returns findings for a question', async () => {
    const out = await win.AgenticWeb.researcher('What is an agent network?');
    assert.ok(out && typeof out.findings === 'string' && out.findings.length > 0, 'researcher returned no findings');
  });

  // --- 4. the whole network runs end to end ------------------------------
  await test('run() drives planner -> researcher -> writer and returns an answer', async () => {
    const steps = [];
    const result = await win.AgenticWeb.run('Explain the agentic web.', (ev) => steps.push(ev.step + ':' + ev.status));
    assert.ok(result && typeof result.answer === 'string' && result.answer.length > 0, 'run() returned no answer');
    assert.ok(Array.isArray(result.findings) && result.findings.length > 0, 'run() returned no findings');
    assert.ok(steps.includes('planner:start'), 'planner never started');
    assert.ok(steps.includes('writer:done'), 'writer never finished');
  });

  // --- 5. the CommonJS surface other agentic websites call --------------
  await test('require() publishes the same callable surface', async () => {
    const api = require(RUNTIME);
    assert.strictEqual(typeof api.run, 'function', 'module.exports.run missing');
    const result = await api.run('Ping from another agentic website.');
    assert.ok(result && typeof result.answer === 'string' && result.answer.length > 0, 'require()d run() returned no answer');
  });

  // --- 6. the page actually loads the runtime ---------------------------
  await test('index.html loads runtime.js as its script', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const m = html.match(/<script[^>]*src=["']([^"']+)["']/i);
    assert.ok(m, 'index.html has no script src');
    const src = m[1].replace(/^\.\//, '');
    assert.ok(fs.existsSync(path.join(ROOT, src)), 'script src missing: ' + src);
    assert.strictEqual(src, 'runtime.js', 'page does not load the runtime');
  });

  // --- 7. the LLM configuration surface is wired to the runtime ---------
  await test('configure() records endpoint, model and key without leaking the key', () => {
    const api = win.AgenticWeb;
    const state = api.configure({ endpoint: 'https://example.test/v1', model: 'm', apiKey: 'secret' });
    assert.strictEqual(state.endpoint, 'https://example.test/v1');
    assert.strictEqual(state.model, 'm');
    assert.strictEqual(state.hasKey, true);
    assert.strictEqual(state.apiKey, undefined, 'configure() echoed the key back');
    assert.strictEqual(api.isConfigured(), true);
  });

  // --- report -----------------------------------------------------------
  console.log('');
  console.log(passed + ' passed, ' + failures.length + ' failed');
  if (failures.length) {
    for (const [name, err] of failures) {
      console.error('\n--- ' + name + ' ---\n' + (err && err.stack ? err.stack : err));
    }
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('suite crashed: ' + (err && err.stack ? err.stack : err));
  process.exit(1);
});
