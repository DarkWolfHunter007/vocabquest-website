// The report form. It posts to a Google Apps Script web app, which saves the report.
// The script's address ends in /exec. While it is empty, the form says it isn't open yet.
const SEND_TO = '';

{
const $ = id => document.getElementById(id);
const form = $('form'), send = $('send'), bad = $('bad');
const ASK = { bug: 'What went wrong?', feature: 'What should the game do?', improvement: 'What could be better?', other: 'What would you like to say?' };
const WHY = {
  short: 'Please write a little more, at least 10 letters.',
  links: 'Please keep it to two links or fewer, then send it again.',
  busy: 'Too many reports are coming in right now. Your words are still here, so please try again in an hour.',
  spam: 'This looked like an automatic message. Reload the page and try again.',
};
const FAILED = 'That didn’t send. Your words are still here, so check your connection and try again.';
let id = crypto.randomUUID();

function say(message) { bad.textContent = message; if (message) bad.focus(); }

function showType() {
  const type = form.elements.type.value;
  $('textName').textContent = ASK[type];
  for (const part of form.querySelectorAll('[data-bug]')) part.hidden = type !== 'bug';
}

async function post() {
  const f = form.elements, bug = f.type.value === 'bug';
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 45000);
  try {
    // Plain text, because Apps Script can't answer the check a browser makes before posting JSON to another site.
    const answer = await fetch(SEND_TO, {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', signal: stop.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ id, type: f.type.value, text: f.text.value, steps: bug ? f.steps.value : '', phone: bug ? f.phone.value : '', version: bug ? f.version.value : '', nickname: f.nickname.value }),
    });
    return await answer.json();
  } finally { clearTimeout(timer); }
}

form.addEventListener('change', e => { if (e.target.name === 'type') showType(); });

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (send.disabled) return;
  const text = form.elements.text, tooShort = text.value.trim().length < 10;
  text.setAttribute('aria-invalid', tooShort);
  if (tooShort) { bad.textContent = WHY.short; text.focus(); return; }
  say(''); send.disabled = true; send.textContent = 'Sending…';
  try {
    const answer = await post();
    if (answer.ok) { form.reset(); showType(); id = crypto.randomUUID(); form.hidden = true; $('sent').hidden = false; $('sent').focus(); }
    else say(WHY[answer.error] || FAILED);
  } catch { say(FAILED); }
  send.disabled = false; send.textContent = 'Send report';
});

$('more').addEventListener('click', () => { $('sent').hidden = true; form.hidden = false; form.elements.text.focus(); });

showType();
if (SEND_TO) send.disabled = false;
else say('This form isn’t open yet. Please come back soon.');
}
