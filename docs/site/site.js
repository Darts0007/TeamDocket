// Landing page: an interactive copy of the widget, and the waitlist form.

// ---- Waitlist: answers go to the TeamDocket Waitlist Google Form (entry ids read from its public page) ----
const FORM = {
  action: 'https://docs.google.com/forms/d/e/1FAIpQLSd_NPHQ6hlBIX69o4rGeLskSDcvluzovFPhn6qOEuKqi5lFIw/formResponse',
  fields: { email: 'entry.700364483', devices: 'entry.1062062142', size: 'entry.1961103884' },
};

const $ = (s) => document.querySelector(s);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---- Demo widget ----
const ICONS = {
  glasses: '<circle cx="6" cy="15" r="4"/><circle cx="18" cy="15" r="4"/><path d="M14 15a2 2 0 0 0-4 0M2.5 13 5 7c.7-1.3 1.4-2 3-2M21.5 13 19 7c-.7-1.3-1.5-2-3-2"/>',
  smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/>',
  user: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

const PEOPLE = [
  { name: 'Maya', icon: 'glasses', tasks: [
    { text: 'Send supplier quote to finance', urgent: true, meta: 'Today 14:00' },
    { text: 'Update menu prices on the website', meta: '2 Dec', late: true },
    { text: 'Weekly stock count', weekly: true, done: true },
    { text: 'Delivery app listing', group: '1/3' },
  ] },
  { name: 'Leo', icon: 'smile', tasks: [
    { text: 'Fix the card machine', urgent: true, meta: 'Tomorrow' },
    { text: 'Train the new barista', meta: 'Fri', done: true },
    { text: 'Order cups and lids', done: true },
  ] },
  { name: 'Sam', icon: 'user', tasks: [
    { text: 'Instagram post for the new menu', meta: 'Thu' },
    { text: 'Reply to catering enquiries' },
  ] },
];
let who = 0;

function score(p) {
  if (!p.tasks.length) return 0;
  return Math.round((p.tasks.filter((t) => t.done).length / p.tasks.length) * 100) / 10;
}

function renderPeople() {
  $('#people').innerHTML = PEOPLE.map((p, n) => `<button type="button" aria-pressed="${n === who}" data-who="${n}">${svg(p.icon)}${p.name}</button>`).join('');
}

function renderTasks() {
  const p = PEOPLE[who];
  const open = p.tasks.map((t, n) => [t, n]).filter(([t]) => !t.done), done = p.tasks.map((t, n) => [t, n]).filter(([t]) => t.done);
  const row = ([t, n]) => `<li class="${t.urgent && !t.done ? 'urgent' : ''}"><label>
    ${t.group ? `<span class="w-folder">${svg('folder')}</span><input type="checkbox" class="sr" data-n="${n}" ${t.done ? 'checked' : ''}>`
      : `<input type="checkbox" data-n="${n}" ${t.done ? 'checked' : ''}>`}
    <span class="txt">${esc(t.text)}</span>
    <span class="meta${t.late && !t.done ? ' late' : ''}">${t.weekly ? svg('repeat') : esc(t.group || t.meta || '')}</span>
  </label></li>`;
  $('#tasks').innerHTML = open.map(row).join('') + (done.length ? `<li class="w-done-head">Done ${done.length}</li>` + done.map(row).join('') : '');
  $('#score').textContent = score(p);
}

$('#people').addEventListener('click', (e) => {
  const b = e.target.closest('[data-who]');
  if (!b) return;
  who = Number(b.dataset.who);
  renderPeople(); renderTasks();
});
$('#tasks').addEventListener('change', (e) => {
  const t = PEOPLE[who].tasks[Number(e.target.dataset.n)];
  t.done = e.target.checked;
  renderTasks();
});
$('#add').addEventListener('submit', (e) => {
  e.preventDefault();
  let text = $('#add-text').value.trim();
  if (!text) return;
  const urgent = /(^|\s)!(\s|$)/.test(text);
  text = text.replace(/(^|\s)!(\s|$)/g, ' ').trim() || 'New task';
  PEOPLE[who].tasks.unshift({ text, urgent, meta: urgent ? 'Today' : '' });
  $('#add-text').value = '';
  renderTasks();
});

function weekNumber(now = new Date()) {
  const start = new Date(now); start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return Math.ceil(start.getDate() / 7);
}
$('#week').textContent = `Week ${weekNumber()}`;

function tick() {
  $('#clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
renderPeople(); renderTasks(); tick();
setInterval(tick, 30000);

// ---- Forms: the hero sends just the email; the waitlist section adds two optional answers. One click, one send. ----
const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 200;

// Google Forms doesn't let another site read its reply, so only a network failure can be seen here.
async function send(answers) {
  const body = new URLSearchParams();
  for (const [key, entry] of Object.entries(FORM.fields)) for (const v of [].concat(answers[key] || [])) if (v) body.append(entry, v);
  await fetch(FORM.action, { method: 'POST', mode: 'no-cors', body });
}

// Check the email, send, and swap to the thank-you; on a network failure say so and keep what they typed.
async function submit({ input, error, button, answers, done }) {
  const email = input.value.trim();
  if (!validEmail(email)) { error.textContent = 'Enter an email address like name@company.com.'; input.focus(); return; }
  error.textContent = '';
  button.disabled = true;
  const label = button.textContent;
  button.textContent = 'Joining…';
  try { await send({ ...answers(), email }); } catch {
    button.disabled = false;
    button.textContent = label;
    error.textContent = 'Couldn’t send. Check your connection and try again.';
    return;
  }
  done();
}

const hero = $('#hero-join');
hero.addEventListener('submit', (e) => {
  e.preventDefault();
  submit({
    input: $('#hero-email'), error: $('#hero-error'), button: hero.querySelector('button'), answers: () => ({}),
    done: () => { hero.hidden = true; $('#hero-done').hidden = false; $('#hero-done').focus(); },
  });
});

const form = $('#join');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(form);
  submit({
    input: $('#email'), error: $('#email-error'), button: form.querySelector('button[type=submit]'),
    answers: () => ({ devices: data.getAll('devices'), size: data.get('size') || '' }),
    done: () => { $('#step-form').hidden = true; $('#step-done').hidden = false; $('#step-done').focus(); },
  });
});

// ---- Features: the pinned window shows the view for the feature in the middle of the screen ----
const steps = document.querySelectorAll('.f-step'), views = document.querySelectorAll('.f-view');
const featureObserver = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const n = Number(e.target.dataset.view);
    steps.forEach((s, i) => s.classList.toggle('on', i === n));
    views.forEach((v, i) => v.classList.toggle('on', i === n));
  }
}, { rootMargin: '-45% 0px -45% 0px' });
steps.forEach((s) => featureObserver.observe(s));
