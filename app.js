// app.js — the page. Imports only loadNetwork and callAgent from runtime.js.
//
// WHY the engagement book and the contrast (Father, 1 Dec 2026: "you SHOW them
// WHY", "actions speak louder than words", and products a user wants "instead
// of the painful alternative"): the hall used to forget every card the moment
// the tab closed, so a returning visitor found an empty desk - nothing acted out
// why they would come back - and the old way of doing the job was never named on
// the page. The book keeps each engagement in this browser's own store, renders
// it before a new job, and puts "Book again" one click away: the second visit is
// the argument. The contrast band states the steps this surface removes, as
// facts about two ways of working, never as a metric nobody measured.

import { loadNetwork, callAgent } from './runtime.js';

const BOOK_KEY = 'booking-hall.engagements';
const BOOK_LIMIT = 20;

const form = document.getElementById('job-form');
const input = document.getElementById('job-input');
const findButton = document.getElementById('find-button');
const doorsList = document.getElementById('doors');
const corridorStatus = document.getElementById('corridor-status');

const stateIdle = document.getElementById('state-idle');
const stateLoading = document.getElementById('state-loading');
const stateError = document.getElementById('state-error');
const stateSuccess = document.getElementById('state-success');

const loadingOrigin = document.getElementById('loading-origin');
const errorText = document.getElementById('error-text');
const retryButton = document.getElementById('retry-button');

const cardOrigin = document.getElementById('card-origin');
const cardRequest = document.getElementById('card-request');
const cardAnswer = document.getElementById('card-answer');
const cardTimestamp = document.getElementById('card-timestamp');
const cardReceipt = document.getElementById('card-receipt');

const bookList = document.getElementById('book-list');
const bookStatus = document.getElementById('book-status');

let network = null;
let lastJob = '';
let lastSpecialist = null;

function showState(name) {
  stateIdle.hidden = name !== 'idle';
  stateLoading.hidden = name !== 'loading';
  stateError.hidden = name !== 'error';
  stateSuccess.hidden = name !== 'success';
}

function clearDoorStates() {
  for (const door of doorsList.querySelectorAll('.door')) {
    door.classList.remove('is-lit', 'is-dimmed');
  }
}

function lightDoor(id) {
  clearDoorStates();
  const door = doorsList.querySelector(`[data-specialist-id="${id}"]`);
  if (door) {
    door.classList.add('is-lit');
  }
}

function dimDoor(id) {
  const door = doorsList.querySelector(`[data-specialist-id="${id}"]`);
  if (door) {
    door.classList.remove('is-lit');
    door.classList.add('is-dimmed');
  }
}

function renderDoors(specialists) {
  doorsList.textContent = '';
  for (const specialist of specialists) {
    const item = document.createElement('li');
    item.className = 'door';
    item.dataset.specialistId = specialist.id;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'door-button';
    button.setAttribute('aria-label', `Knock on ${specialist.name} at ${specialist.origin}`);

    const name = document.createElement('span');
    name.className = 'door-name';
    name.textContent = specialist.name;

    const origin = document.createElement('span');
    origin.className = 'door-origin';
    origin.textContent = specialist.origin;

    button.append(name, origin);
    button.addEventListener('click', () => {
      const job = input.value.trim() || `I need ${specialist.skills[0]}`;
      input.value = job;
      knock(specialist, job);
    });

    item.append(button);
    doorsList.append(item);
  }
}

function chooseSpecialist(job) {
  const words = job.toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const specialist of network.specialists) {
    let score = 0;
    for (const skill of specialist.skills) {
      if (words.includes(skill.toLowerCase())) {
        score += 1;
      }
    }
    if (score > bestScore) {
      best = specialist;
      bestScore = score;
    }
  }
  return best || network.specialists[0];
}

function readBook() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(BOOK_KEY) || '[]');
    return Array.isArray(parsed)
      ? parsed.filter((entry) => entry && entry.request && entry.answer && entry.specialist)
      : [];
  } catch (error) {
    return [];
  }
}

function writeBook(entries) {
  try {
    window.localStorage.setItem(BOOK_KEY, JSON.stringify(entries.slice(0, BOOK_LIMIT)));
  } catch (error) {
    // A private window or a full store: the card still shows, and the page says
    // the book cannot keep it rather than pretending it did.
    bookStatus.textContent = 'This browser will not keep your book, so this engagement is only on screen now.';
  }
}

function recordEngagement(specialist, exchange) {
  const book = readBook();
  book.unshift({
    name: specialist.name,
    origin: exchange.origin,
    request: exchange.request,
    answer: exchange.answer,
    timestamp: exchange.timestamp,
    receipt: exchange.receipt,
    specialist: {
      id: specialist.id,
      name: specialist.name,
      origin: specialist.origin,
      receipt: specialist.receipt,
      skills: Array.isArray(specialist.skills) ? specialist.skills : []
    }
  });
  writeBook(book);
}

function bookAgain(entry) {
  const known = network && network.specialists.find((s) => s.id === entry.specialist.id);
  const specialist = known || entry.specialist;
  if (!specialist || !specialist.receipt) {
    corridorStatus.textContent = 'That door is not in the hall today.';
    return;
  }
  input.value = entry.request;
  knock(specialist, entry.request);
}

function renderBook() {
  const entries = readBook();
  bookList.textContent = '';
  if (entries.length === 0) {
    if (bookStatus.textContent === '') {
      bookStatus.textContent = 'Nothing booked yet. Your first engagement is kept here, so the next visit starts where this one ends.';
    }
    return;
  }
  const specialists = new Set(entries.map((entry) => entry.specialist.id || entry.origin));
  bookStatus.textContent = `${entries.length} engagement${entries.length === 1 ? '' : 's'} with ${specialists.size} specialist${specialists.size === 1 ? '' : 's'} — kept in this browser, so the next visit starts where this one ends.`;

  for (const entry of entries) {
    const item = document.createElement('li');
    item.className = 'book-entry';

    const head = document.createElement('p');
    head.className = 'book-head';
    const name = document.createElement('span');
    name.className = 'book-name';
    name.textContent = entry.name || entry.origin;
    const when = document.createElement('time');
    when.className = 'book-when';
    when.dateTime = entry.timestamp || '';
    when.textContent = entry.timestamp || '';
    head.append(name, when);

    const job = document.createElement('p');
    job.className = 'book-job';
    job.textContent = `\u201C${entry.request}\u201D`;

    const answer = document.createElement('p');
    answer.className = 'book-answer';
    answer.textContent = entry.answer;

    const foot = document.createElement('p');
    foot.className = 'book-foot';
    const receipt = document.createElement('a');
    receipt.className = 'receipt-link';
    receipt.href = entry.receipt;
    receipt.textContent = 'Raw receipt';
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'book-again';
    again.textContent = 'Book again';
    again.addEventListener('click', () => bookAgain(entry));
    foot.append(receipt, again);

    item.append(head, job, answer, foot);
    bookList.append(item);
  }
}

async function knock(specialist, job = '') {
  const words = typeof job === 'string' && job.trim() !== '' ? job.trim() : lastJob;
  if (words === '') {
    input.focus();
    return;
  }
  lastSpecialist = specialist;
  lastJob = words;
  findButton.disabled = true;
  corridorStatus.textContent = '';
  loadingOrigin.textContent = specialist.origin;
  lightDoor(specialist.id);
  showState('loading');

  try {
    const exchange = await callAgent(specialist, words);
    cardOrigin.textContent = exchange.origin;
    cardOrigin.href = exchange.origin;
    cardRequest.textContent = exchange.request;
    cardAnswer.textContent = exchange.answer;
    cardTimestamp.textContent = exchange.timestamp;
    cardTimestamp.setAttribute('datetime', exchange.timestamp);
    cardReceipt.href = exchange.receipt;
    showState('success');
    recordEngagement(specialist, exchange);
    renderBook();
    corridorStatus.textContent = `Booked with ${specialist.name}. It is in your book below.`;
  } catch (error) {
    dimDoor(specialist.id);
    errorText.textContent = `That door didn't answer. Try another. (${error.message})`;
    showState('error');
    corridorStatus.textContent = '';
  } finally {
    findButton.disabled = false;
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const job = input.value.trim();
  if (job === '') {
    input.focus();
    return;
  }
  lastJob = job;
  knock(chooseSpecialist(job), job);
});

retryButton.addEventListener('click', () => {
  if (lastSpecialist) {
    knock(lastSpecialist, lastJob);
  } else {
    showState('idle');
  }
});

renderBook();

loadNetwork()
  .then((manifest) => {
    network = manifest;
    renderDoors(manifest.specialists);
    corridorStatus.textContent = `${manifest.specialists.length} specialists are in the hall.`;
  })
  .catch((error) => {
    corridorStatus.textContent = `The hall could not be opened: ${error.message}`;
  });
