// The report form. It posts to a Google Apps Script web app, which saves the report.
// The script's address ends in /exec. While it is empty, the form says it isn't open yet.
const SEND_TO = '';

{
const $ = id => document.getElementById(id);
const form = $('form'), send = $('send'), bad = $('bad');
const ASK = { bug: 'What went wrong?', feature: 'What should the game do?', improvement: 'What could be better?', other: 'What would you like to say?' };
const WHY = {
  needsPicture: 'Please add a screenshot of the problem. If the game crashed or won’t open, tick the box under it instead.',
  picture: 'That screenshot can’t be used. Please try another one.',
  slow: 'The report list is busy. Your words are still here, so please try again in a minute.',
  short: 'Please write a little more, at least 10 letters.',
  links: 'Please keep it to two links or fewer, then send it again.',
  busy: 'Too many reports are coming in right now. Your words are still here, so please try again in an hour.',
  spam: 'This looked like an automatic message. Reload the page and try again.',
};
const FAILED = 'That didn’t send. Your words are still here, so check your connection and try again.';
const SIDE = 1600, BYTES = 1400000; // The script takes pictures up to 2000 pixels and 1.5 MB.
let id = crypto.randomUUID(), picture = null;

// Redraws the picture smaller, as a JPEG. That also drops hidden details such as where a photo was taken.
async function shrink(file) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas'), draw = canvas.getContext('2d');
  for (let side = SIDE, quality = .85; side > 500; side *= .8, quality -= .08) {
    const scale = Math.min(1, side / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    draw.fillStyle = '#fff'; draw.fillRect(0, 0, canvas.width, canvas.height);
    draw.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', quality));
    if (blob && blob.size <= BYTES) return blob;
  }
  throw new Error('Too big');
}

const base64 = blob => new Promise((done, fail) => {
  const reader = new FileReader();
  reader.onload = () => done(reader.result.split(',')[1]);
  reader.onerror = fail;
  reader.readAsDataURL(blob);
});

function setPicture(blob) {
  const view = $('shotView');
  if (view.src) URL.revokeObjectURL(view.src);
  picture = blob; view.hidden = $('shotDrop').hidden = !blob;
  if (blob) view.src = URL.createObjectURL(blob); else { view.removeAttribute('src'); $('shot').value = ''; }
  $('shotDo').textContent = blob ? 'Change it' : 'Add a screenshot';
}

function say(message) { bad.textContent = message; if (message) bad.focus(); }

function showType() {
  const type = form.elements.type.value;
  $('textName').textContent = ASK[type];
  for (const part of form.querySelectorAll('[data-bug]')) part.hidden = type !== 'bug';
  $('shotOpt').hidden = needsPicture();
}

function needsPicture() { return form.elements.type.value === 'bug' && !$('crash').checked; }

async function post() {
  const f = form.elements, bug = f.type.value === 'bug';
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 120000);
  try {
    const shot = picture ? await base64(picture) : '';
    // Plain text, because Apps Script can't answer the check a browser makes before posting JSON to another site.
    const answer = await fetch(SEND_TO, {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', signal: stop.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ id, type: f.type.value, text: f.text.value, picture: shot, crash: bug && f.crash.checked, steps: bug ? f.steps.value : '', phone: bug ? f.phone.value : '', version: bug ? f.version.value : '', nickname: f.nickname.value }),
    });
    return await answer.json();
  } finally { clearTimeout(timer); }
}

form.addEventListener('change', e => { if (e.target.name === 'type' || e.target.id === 'crash') showType(); });

$('shot').addEventListener('change', async () => {
  const file = $('shot').files[0];
  if (!file) return;
  bad.textContent = ''; send.disabled = true;
  try { setPicture(await shrink(file)); } catch { setPicture(null); say(WHY.picture); }
  send.disabled = !SEND_TO;
});

$('shotDrop').addEventListener('click', () => { setPicture(null); $('shot').focus(); });

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (send.disabled) return;
  const text = form.elements.text, tooShort = text.value.trim().length < 10;
  text.setAttribute('aria-invalid', tooShort);
  if (tooShort) { bad.textContent = WHY.short; text.focus(); return; }
  if (needsPicture() && !picture) { bad.textContent = WHY.needsPicture; $('shot').focus(); return; }
  say(''); send.disabled = true; send.textContent = 'Sending…';
  try {
    const answer = await post();
    if (answer.ok) { $('lost').hidden = !answer.pictureLost; form.reset(); setPicture(null); showType(); id = crypto.randomUUID(); form.hidden = true; $('sent').hidden = false; $('sent').focus(); }
    else say(WHY[answer.error] || FAILED);
  } catch { say(FAILED); }
  send.disabled = false; send.textContent = 'Send report';
});

$('more').addEventListener('click', () => { $('sent').hidden = true; form.hidden = false; form.elements.text.focus(); });

showType();
if (SEND_TO) send.disabled = false;
else bad.textContent = 'This form isn’t open yet. Please come back soon.';
}
