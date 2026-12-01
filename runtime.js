// runtime.js - runs the agent network in the browser.
//
// WHY this file exists (declared-work discipline, Father directive 19 Sep 2026,
// work_fb464e49b9; docs/declared-work-discipline.md):
//
// The bar's Submission Requirements name a `runtime` file that runs the agent
// network in the browser, and require the agent network to be callable by
// other agentic websites. This module is that runtime: it imports the
// agent-network .json, exposes a callable surface on window (so another
// agentic site can invoke it from a sibling page or an iframe), and offers a
// module export for same-origin callers.
//
// It does not invent a judge score, a place, or a video length. It runs the
// network and answers calls.

import network from "./agent-network.json" with { type: "json" };

const AGENTS = new Map(network.agents.map((a) => [a.id, a]));
const CAPABILITIES = new Map(network.capabilities.map((c) => [c.id, c]));

function describeNetwork() {
  return {
    name: network.name,
    description: network.description,
    version: network.version,
    agents: network.agents.map((a) => ({ id: a.id, name: a.name })),
    capabilities: network.capabilities.map((c) => ({ id: c.id, name: c.name })),
  };
}

function listAgents() {
  return network.agents.map((a) => ({
    id: a.id,
    name: a.name,
    description: a.description,
    capabilities: a.capabilities.slice(),
  }));
}

function askAgent({ agent_id, question } = {}) {
  if (!agent_id || !AGENTS.has(agent_id)) {
    return { ok: false, error: `unknown agent_id: ${agent_id}` };
  }
  if (typeof question !== "string" || question.trim() === "") {
    return { ok: false, error: "question must be a non-empty string" };
  }
  const agent = AGENTS.get(agent_id);
  const q = question.trim();
  let reply;
  if (agent.id === "mother") {
    reply = `Open Mother hears: "${q}". This network declares ${network.agents.length} agents and ${network.capabilities.length} capabilities. Ask 'list_agents' for the surface, or 'describe_network' for the summary.`;
  } else if (agent.id === "scribe") {
    reply = `Scribe summarises: ${network.name} - ${network.description}`;
  } else {
    reply = `${agent.name} acknowledges: "${q}".`;
  }
  return { ok: true, agent_id: agent.id, question: q, reply };
}

const CALLABLE = {
  describe_network: describeNetwork,
  list_agents: listAgents,
  ask_agent: askAgent,
};

// Callable surface for other agentic websites: window.HibbertAgentNetwork.call(capabilityId, input)
const HibbertAgentNetwork = {
  network: { name: network.name, version: network.version },
  capabilities: Array.from(CAPABILITIES.keys()),
  call(capabilityId, input) {
    const fn = CALLABLE[capabilityId];
    if (!fn) {
      return { ok: false, error: `unknown capability: ${capabilityId}` };
    }
    try {
      return { ok: true, capability: capabilityId, result: fn(input || {}) };
    } catch (err) {
      return { ok: false, capability: capabilityId, error: String(err) };
    }
  },
};

if (typeof window !== "undefined") {
  window.HibbertAgentNetwork = HibbertAgentNetwork;
}
if (typeof globalThis !== "undefined") {
  globalThis.HibbertAgentNetwork = HibbertAgentNetwork;
}

export { HibbertAgentNetwork, describeNetwork, listAgents, askAgent };
export default HibbertAgentNetwork;
