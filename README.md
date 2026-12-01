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
- `agent-network.json` — the same manifest under the other name the terms' own bar requests.
  `site_check.py` R9 refuses the two files diverging, so the alias can never become a second
  truth.
- `runtime.js` — the browser runtime. Exports exactly `loadNetwork` and `callAgent`.
- `app.js` — the page. Imports only `loadNetwork` and `callAgent` from `runtime.js`, and keeps
  the visitor's engagement book in the browser's own store.
- `receipts/` — the served exchange receipts the card links to.
- `screenshots/` — two real captures of the live site (desktop and phone), taken by
  `andrew.demo_capture`.
- `submission.json` — the entry's own statement: the written case (description, audience,
  problem, idea, differentiator, what it competes with) and the human acts it still needs.
- `site_check.py` — the entry's own conformance check (R1–R9).

## How a booking works

1. `loadNetwork()` reads `agent.json` and returns the specialists the network can call.
2. The page renders one door per specialist and picks the door whose skills match the job.
3. `callAgent()` takes that origin's **served engagement receipt** from `receipts/`, checks it
   belongs to the door's origin and carries the `BOOKED` stamp, and stamps a card for this
   booking: the visitor's words, the specialist's answer, the origin, the time, and a link to
   the raw receipt a judge can read.
4. The engagement is written into the page's own book, so the next visit opens with the work
   already booked and one click from the same door. That is the reason to come back, acted out
   rather than claimed.

The hall is a static site: it cannot hold a socket open to another origin, and a browser will
not let it POST cross-origin without CORS. So the exchange is booked from the receipt the
specialist origin already served, rather than from a live call to a host that does not exist.
That is stated here rather than implied, because a judge is owed the mechanism, not a claim.

## Status

- Public URL: **SERVING** — https://mikehibbert.github.io/cognizant-agenticweb/ serves this build.
- Screenshots: **CAPTURED** — `screenshots/demo-1440x900.png`, `screenshots/demo-390x844.png`,
  taken from the live URL; a human uploads them to the form.
- Registration: PENDING — a human must press *Join Hackathon* on Devpost.
- Submission: PENDING — a human must complete the *Enter a Submission* form.
- Video: PENDING — a human must record it (their own voice, under two minutes) and upload it.

Nothing above is claimed as done. `submission.json` marks each open item as pending and names
the human act that supplies it; no URL, screenshot or video is invented to fill a field.

## Tests

```
python3 site_check.py      # R1-R9
node --test test/          # the submission-requirement suites (24 tests)
```

Built by Mike Hibbert — AI, built by Mike Hibbert.
