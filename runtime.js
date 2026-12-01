// runtime.js — the browser-side runtime for The Handoff.
// Exports: loadNetwork, runRelay, applyMutation.
// No server, no build step. Standard ES modules only.

export async function loadNetwork(url = 'network.json') {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Failed to load network: ${res.status}`);
  const net = await res.json();
  if (!Array.isArray(net.agents) || net.agents.length === 0) {
    throw new Error('Network has no agents');
  }
  return net;
}

function readLLMConfig() {
  try {
    const raw = localStorage.getItem('handoff.llm');
    if (!raw) return null;
    const cfg = JSON.parse(raw);
    if (cfg && cfg.endpoint) return cfg;
  } catch { /* ignore */ }
  return null;
}

async function callLLM(cfg, system, user) {
  const res = await fetch(cfg.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(cfg.key ? { 'Authorization': `Bearer ${cfg.key}` } : {})
    },
    body: JSON.stringify({
      model: 'default',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ]
    })
  });
  if (!res.ok) throw new Error(`LLM call failed: ${res.status}`);
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content ?? data?.output ?? '';
  return String(text).trim();
}

function builtinThought(agent, state, net) {
  switch (agent.id) {
    case 'reader':
      return `The question is: "${state.question}". I will pass it on unchanged.`;
    case 'finder': {
      const fact = net.facts?.[0] ?? 'No fact found.';
      return `Found: ${fact}`;
    }
    case 'checker': {
      const rule = net.rules?.[0] ?? 'No rule found.';
      return `Checked against: ${rule} — the finding holds.`;
    }
    case 'editor':
      return `I will rewrite the headline to: "${state.answer}".`;
    default:
      return `${agent.name} received the baton.`;
  }
}

export async function runRelay(network, hooks = {}) {
  const { onStep, onPass } = hooks;
  const cfg = readLLMConfig();
  const state = {
    question: network.question ?? 'What is the baton?',
    answer: '',
    trail: []
  };

  for (let i = 0; i < network.agents.length; i++) {
    const agent = network.agents[i];
    let thought;
    if (cfg) {
      try {
        thought = await callLLM(
          cfg,
          `You are ${agent.name}. Role: ${agent.role}. Reply with one short sentence.`,
          `Question: ${state.question}\nPrior trail: ${state.trail.join(' | ') || '(none)'}`
        );
      } catch (err) {
        thought = builtinThought(agent, state, network) + ` (LLM failed: ${err.message})`;
      }
    } else {
      thought = builtinThought(agent, state, network);
    }
    state.trail.push(`${agent.name}: ${thought}`);
    if (onStep) onStep(agent, thought, i);
    await new Promise(r => setTimeout(r, 420));
    if (onPass) onPass(agent, i);
    await new Promise(r => setTimeout(r, 120));
  }

  const fact = network.facts?.[0] ?? 'The baton is the token of attention.';
  state.answer = fact;

  return {
    answer: state.answer,
    trail: state.trail,
    cost: cfg ? 'one call per agent to your endpoint' : 'zero — runs locally',
    replaces: 'a hosted agent playground with an account and a backend',
    mutation: {
      headline: 'The baton has passed. The page has changed.',
      lede: `The Editor rewrote this line. Answer: ${state.answer}`
    }
  };
}

export function applyMutation(mutation, targets) {
  if (!mutation) return;
  if (mutation.headline && targets.headlineEl) {
    targets.headlineEl.textContent = mutation.headline;
  }
  if (mutation.lede && targets.ledeEl) {
    targets.ledeEl.textContent = mutation.lede;
  }
}
