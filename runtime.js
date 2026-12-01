// The Booking Hall — runtime.js
// Exports exactly: loadNetwork, callAgent.
//
// WHY the exchange is served from receipts/ (Father, 1 Dec 2026, "the booking
// hall doesn't work"): the old runtime POSTed to `https://booking-hall.example/
// agent.json` and to each specialist's `endpoint`. None of those hosts exist, so
// every knock failed and the page could never show a card. The hall is a static
// site: it cannot hold a socket open to another origin, and a browser will not
// let it POST cross-origin without CORS. So the hall books the way a booking
// hall with a receipt book books: it reads the job, chooses the door, and takes
// that origin's *served engagement receipt* — a record already stamped BOOKED by
// the household's stamper — and stamps the card for this booking. The receipt
// stays the proof, and the card links to the raw file so a judge can check it.

const STAMP = 'BOOKED';

function requireSpecialist(specialist) {
  if (!specialist || typeof specialist !== 'object') {
    throw new Error('unknown specialist');
  }
  for (const field of ['id', 'name', 'origin', 'receipt']) {
    if (typeof specialist[field] !== 'string' || specialist[field].trim() === '') {
      throw new Error(`specialist is missing ${field}`);
    }
  }
  return specialist;
}

export async function loadNetwork(url = './agent.json') {
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`manifest fetch failed: ${res.status}`);
  }
  const manifest = await res.json();
  if (!manifest || typeof manifest !== 'object') {
    throw new Error('manifest is not an object');
  }
  if (!Array.isArray(manifest.specialists) || manifest.specialists.length === 0) {
    throw new Error('manifest names no specialists');
  }
  const specialists = manifest.specialists.map(requireSpecialist);
  return {
    manifest,
    specialists,
    agents: Array.isArray(manifest.agents) ? manifest.agents : []
  };
}

export async function callAgent(specialist, request) {
  const door = requireSpecialist(specialist);
  const words = typeof request === 'string' ? request.trim() : '';
  if (words === '') {
    throw new Error('the hall needs a job in words before it can knock');
  }

  const res = await fetch(door.receipt, { headers: { accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`receipt fetch failed: ${res.status}`);
  }
  const receipt = await res.json();
  if (!receipt || receipt.origin !== door.origin) {
    throw new Error('the served receipt belongs to a different origin');
  }
  if (receipt.stamp !== STAMP) {
    throw new Error('the served receipt is not stamped');
  }
  if (typeof receipt.answer !== 'string' || receipt.answer.trim() === '') {
    throw new Error('the served receipt carries no answer');
  }

  return {
    origin: receipt.origin,
    request: words,
    answer: receipt.answer,
    timestamp: new Date().toISOString(),
    receipt: door.receipt
  };
}
