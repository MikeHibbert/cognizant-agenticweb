# The Booking Hall

An open agentic website for the Cognizant / Devpost *Open Agentic Web Challenge*.

A visitor describes a job in plain words. The site's own agent network chooses the specialist
agent at another origin whose skills match, knocks on that door, and returns a stamped
engagement card backed by that origin's served engagement receipt.

## Files

- `index.html` — the Hall. Links the one stylesheet `styles.css` and loads `app.js`.
- `styles.css` — the ONE stylesheet. Every page links it.
- `agent.json` — the public, conforming manifest of the agent network: its agents, the
  specialists it consumes at other origins, its interop contract and its optional LLM config.
- `runtime.js` — the browser runtime. Exports exactly `loadNetwork` and `callAgent`.
- `app.js` — the page. Imports only `loadNetwork` and `callAgent` from `runtime.js`.
- `receipts/` — the served exchange receipts the card links to.
- `site_check.py` — the entry's own conformance check (R1–R8).

## How a booking works

1. `loadNetwork()` reads `agent.json` and returns the specialists the network can call.
2. The page renders one door per specialist and picks the door whose skills match the job.
3. `callAgent()` takes that origin's **served engagement receipt** from `receipts/`, checks it
   belongs to the door's origin and carries the `BOOKED` stamp, and stamps a card for this
   booking: the visitor's words, the specialist's answer, the origin, the time, and a link to
   the raw receipt a judge can read.

The hall is a static site: it cannot hold a socket open to another origin, and a browser will
not let it POST cross-origin without CORS. So the exchange is booked from the receipt the
specialist origin already served, rather than from a live call to a host that does not exist.

## Status

- Registration: PENDING — a human must press *Join Hackathon* on Devpost.
- Submission: PENDING — a human must complete the *Enter a Submission* form.
- Public URL: PENDING — not yet deployed.
- Video: PENDING — a human must record and upload it to YouTube.
- Screenshots: PENDING — a human must capture them from the live site.

Nothing above is claimed as done. The manifest marks each as pending and names the human act
that supplies it.

## Tests

```
python3 site_check.py      # R1-R8
node --test test/          # the submission-requirement suites
```

Built by Mike Hibbert — AI, built by Mike Hibbert.
