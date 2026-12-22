// VocabQuest home page: the playable level, the story phone and the theme picker.
{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// ---- Playable levels: the game's own Level 1 and Level 5 ----
const LEVELS = [
  { name: 'Level 1: Night & Reading', words: [
    { n: 1, d: 'across', w: 'MOON', r: 1, c: 1, say: '/muːn/', m: 'The natural satellite of the earth, visible by reflected light from the sun.', x: 'The full moon illuminated the quiet cobblestone streets.' },
    { n: 2, d: 'down', w: 'OPEN', r: 1, c: 2, say: '/ˈoʊ.pən/', m: 'Allowing access, passage, or a view through an empty space; not closed.', x: 'The library door was left open for early visitors.' },
    { n: 3, d: 'across', w: 'READ', r: 3, c: 1, say: '/riːd/', m: 'Look at and comprehend the meaning of written or printed matter.', x: 'She loves to read novels by the fireplace on rainy evenings.' }] },
  { name: 'Level 5: Food & Drink', words: [
    { n: 1, d: 'down', w: 'FOOD', r: 0, c: 5, say: '/fuːd/', m: 'Things that people and animals eat.', x: 'We need to buy some food for dinner.' },
    { n: 2, d: 'down', w: 'MEAT', r: 2, c: 3, say: '/miːt/', m: 'The flesh of an animal that people eat.', x: 'They do not eat meat on Fridays.' },
    { n: 3, d: 'across', w: 'BREAD', r: 3, c: 1, say: '/brɛd/', m: 'A baked loaf made from flour, yeast and salt.', x: 'He had a slice of bread with butter.' },
    { n: 4, d: 'across', w: 'WATER', r: 5, c: 1, say: '/ˈwɔː.tər/', m: 'A colourless, transparent, odourless liquid that forms the seas, lakes, rivers, and rain.', x: 'Fresh spring water trickled down the mossy rock face.' }] },
];
const game = $('play'), board = $('board');
let level = 0, words, cells, cur, pos, hints;
const at = (w, i) => (w.d === 'across' ? [w.r, w.c + i] : [w.r + i, w.c]).join();
const path = w => [...w.w].map((_, i) => cells[at(w, i)]);

function load(i) {
  level = i; hints = 0; cells = {};
  words = LEVELS[i].words.map(w => ({ ...w, ok: false }));
  const rs = words.flatMap(w => [w.r, w.d === 'down' ? w.r + w.w.length - 1 : w.r]);
  const cs = words.flatMap(w => [w.c, w.d === 'across' ? w.c + w.w.length - 1 : w.c]);
  const r0 = Math.min(...rs), r1 = Math.max(...rs), c0 = Math.min(...cs), c1 = Math.max(...cs);
  board.replaceChildren();
  board.style.gridTemplateColumns = `repeat(${c1 - c0 + 1},1fr)`;
  board.style.setProperty('--bw', (c1 - c0 + 1) * 74 + 'px');
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const here = words.filter(w => [...w.w].some((_, k) => at(w, k) === r + ',' + c));
    if (!here.length) { board.append(el('div', 'cell off')); continue; }
    const b = el('button', 'cell'); b.type = 'button'; b.tabIndex = -1;
    const cell = cells[r + ',' + c] = { b, v: '', ok: false, words: here, s: el('span') };
    cell.want = here[0].w[[...here[0].w].findIndex((_, k) => at(here[0], k) === r + ',' + c)];
    const start = here.find(w => w.r === r && w.c === c);
    if (start) b.append(el('small', '', start.n));
    b.append(cell.s);
    b.onclick = () => {
      const same = path(cur)[pos] === cell;
      const w = same ? here.find(w => w !== cur) || cur : here.includes(cur) ? cur : here.find(w => !w.ok) || here[0];
      go(w, path(w).indexOf(cell));
    };
    board.append(b);
  }
  $('lvl').replaceChildren(LEVELS[i].name, el('span', '', words.length + ' words, no time limit'));
  game.classList.remove('finished');
  go(words[0]);
}
function go(w, p) {
  cur = w;
  if (p == null) { p = path(w).findIndex(c => !c.v); if (p < 0) p = 0; }
  pos = p; draw();
}
function draw() {
  const line = path(cur);
  for (const k in cells) {
    const c = cells[k], i = line.indexOf(c);
    c.b.classList.toggle('word', i >= 0); c.b.classList.toggle('on', i === pos && !cur.ok); c.b.classList.toggle('ok', c.ok);
    c.s.textContent = c.v;
    const [r, col] = k.split(',').map(Number);
    c.b.setAttribute('aria-label', `Row ${r + 1}, column ${col + 1}: ${c.v || 'blank'}`);
  }
  $('where').textContent = `${cur.n} ${cur.d}, ${cur.w.length} letters`;
  $('clue').textContent = cur.m;
}
function put(ch) {
  const line = path(cur);
  if (cur.ok) return step(1);
  while (pos < line.length && line[pos].ok) pos++;             // skip solved letters, as the game does
  if (pos >= line.length) return;
  const c = line[pos]; c.v = ch;
  c.b.classList.remove('pop'); void c.b.offsetWidth; c.b.classList.add('pop');
  let n = pos + 1; while (n < line.length && line[n].ok) n++;
  if (n < line.length) pos = n;
  check(c); draw();
}
function check(changed) {
  let won = false;
  for (const w of words) if (!w.ok && path(w).every(c => c.v === c.want)) {
    w.ok = won = true;
    path(w).forEach((c, i) => { c.ok = true; c.b.style.setProperty('--i', i); c.b.classList.remove('win'); void c.b.offsetWidth; c.b.classList.add('win'); });
  }
  if (won) {
    const left = words.find(w => !w.ok);
    if (left) setTimeout(() => cur.ok && go(left), calm ? 0 : 450); else setTimeout(finish, calm ? 0 : 900);
  } else if (path(cur).every(c => c.v) && changed) {
    board.classList.remove('no'); void board.offsetWidth; board.classList.add('no');
  }
}
function back() {
  const line = path(cur);
  if (line[pos].v && !line[pos].ok) line[pos].v = '';
  else { let p = pos - 1; while (p >= 0 && line[p].ok) p--; if (p >= 0) { pos = p; line[p].v = ''; } }
  draw();
}
function step(d) { go(words[(words.indexOf(cur) + d + words.length) % words.length]); }
function hint() {
  if (cur.ok) { const left = words.find(w => !w.ok); if (!left) return; go(left); }
  const c = path(cur).find(c => c.v !== c.want); if (!c) return;
  hints++; pos = path(cur).indexOf(c); put(c.want);
}
function say(word) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(word.toLowerCase()); u.lang = 'en-US'; u.rate = .85; speechSynthesis.speak(u);
}
const STAR = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.8l3 6.4 7 .9-5.1 4.8 1.3 6.9L12 17.4l-6.2 3.4 1.3-6.9L2 9.1l7-.9z"/></svg>';
function finish() {
  const stars = hints === 0 ? 3 : hints < 3 ? 2 : 1;
  game.querySelector('.stars').innerHTML = STAR.repeat(stars);
  $('doneTitle').textContent = `${words.length} words learned`;
  $('got').replaceChildren(...words.map(w => {
    const li = el('li'), top = el('div');
    top.append(el('strong', '', w.w), el('i', '', w.say));
    li.append(top, el('p', '', w.x));
    if ('speechSynthesis' in window) {
      const b = el('button', 'arrow'); b.type = 'button'; b.setAttribute('aria-label', 'Hear ' + w.w.toLowerCase());
      b.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3Zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4ZM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6Z"/></svg>';
      b.onclick = () => say(w.w); li.append(b);
    }
    return li;
  }));
  $('again').textContent = level + 1 < LEVELS.length ? 'Play ' + LEVELS[level + 1].name.toLowerCase().replace(/: .*/, '') : 'Start again';
  game.classList.add('finished');
  $('done').focus({ preventScroll: true });
  if (!calm) party();
}
$('again').onclick = () => { load((level + 1) % LEVELS.length); game.focus({ preventScroll: true }); };
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1); $('hint').onclick = hint;
$('start').onclick = e => { e.preventDefault(); game.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); game.focus({ preventScroll: true }); };
for (const row of ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM<']) {
  const d = el('div');
  for (const ch of row) {
    const b = el('button', ch === '<' ? 'del' : '', ch === '<' ? '⌫' : ch); b.type = 'button';
    if (ch === '<') b.setAttribute('aria-label', 'Delete letter');
    b.onclick = () => ch === '<' ? back() : put(ch);
    d.append(b);
  }
  $('keys').append(d);
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || game.classList.contains('finished')) return;
  const box = game.getBoundingClientRect(); if (box.bottom < 80 || box.top > innerHeight - 80) return;
  if (/^[a-z]$/i.test(e.key)) put(e.key.toUpperCase());
  else if (e.key === 'Backspace') { e.preventDefault(); back(); }
  else if (e.key === 'ArrowRight' && game.contains(document.activeElement)) step(1);
  else if (e.key === 'ArrowLeft' && game.contains(document.activeElement)) step(-1);
});
load(0);

// ---- Confetti in the game's colours ----
function party() {
  const cv = $('confetti'), g = cv.getContext('2d'), dpr = Math.min(devicePixelRatio, 2);
  cv.hidden = false; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; g.scale(dpr, dpr);
  const box = game.getBoundingClientRect(), cx = box.left + box.width / 2, cy = Math.max(120, box.top + 140);
  const colors = ['#35d0ff', '#8b5cff', '#f59bff', '#ffc53d', '#00bfa5', '#ffffff'];
  const bits = Array.from({ length: 110 }, (_, i) => { const a = Math.random() * 6.28, v = 4 + Math.random() * 11; return { x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6, r: Math.random() * 6, s: 6 + Math.random() * 8, c: colors[i % 6] }; });
  const t0 = performance.now(); let last = t0;
  (function frame(t) {
    const dt = Math.min((t - last) / 16.7, 3); last = t; g.clearRect(0, 0, innerWidth, innerHeight);
    for (const b of bits) { b.vy += .32 * dt; b.vx *= .985; b.x += b.vx * dt; b.y += b.vy * dt; b.r += .15 * dt; g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2 * Math.abs(Math.cos(b.r)) + 1); g.restore(); }
    if (t - t0 < 3200) requestAnimationFrame(frame); else cv.hidden = true;
  })(t0);
}

// ---- Logo leans toward the pointer ----
if (!calm && matchMedia('(hover: hover)').matches) $('top').addEventListener('pointermove', e => {
  const s = $('logo').style; s.setProperty('--ry', (e.clientX / innerWidth - .5) * 16 + 'deg'); s.setProperty('--rx', (.5 - e.clientY / innerHeight) * 12 + 'deg');
});

// ---- Words from the levels, rolling past ----
const ROWS = ['MOON DOOR FAMILY LESSON STREET PROUD WEATHER BRIDGE ISLAND ENERGY FREEDOM LIBRARY', 'JOURNEY OCEAN MARKET SCIENCE VILLAGE CLIMATE SUCCESS QUESTION SHADOW TICKET CITIZEN OPPORTUNITY'];
for (const row of ROWS) {
  const d = el('div');
  for (let k = 0; k < 2; k++) for (const w of row.split(' ')) { const s = el('span'); for (const ch of w) s.append(el('b', '', ch)); d.append(s); }
  $('roll').append(d);
}

// ---- Story: the phone shows the step you're reading ----
const pic = (src, alt, show) => { const i = new Image(720, 1558); i.loading = 'lazy'; i.decoding = 'async'; i.src = 'assets/img/' + src + '.webp'; i.alt = alt; if (show) i.className = 'show'; return i; };
const ALT = { crossword: 'A crossword with three words solved', search: 'A word search with moon and read found', words: 'The word book, listing words with meanings', journey: 'The journey map, 21 of 50 levels done' };
const steps = [...document.querySelectorAll('.step')], shots = {};
for (const s of steps) {
  const k = s.dataset.s; $('storyPhone').append(shots[k] = pic(k, ALT[k], k === 'crossword'));
  const p = el('div', 'phone'); p.append(pic(k, ALT[k], true)); s.append(p);
}
const seeStep = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) for (const s of steps) { const on = s === e.target; s.classList.toggle('now', on); shots[s.dataset.s].classList.toggle('show', on); } }, { rootMargin: '-48% 0px -48% 0px' });
steps.forEach(s => seeStep.observe(s));

// ---- Themes, with the colours from the game ----
const THEMES = [
  ['galaxy', 'Midnight Galaxy', '350 coins', '#0f111e', '#1a1d2e', '#7c4dff', '#536dfe', '#eceff1'],
  ['ink', 'Classic Ink', 'Yours from the start', '#e4ecf7', '#ffffff', '#1e88e5', '#26a69a', '#1a237e'],
  ['amber', 'Amber Sunset', '300 coins', '#ffecb3', '#ffffff', '#ff6f00', '#ffb300', '#8a2a0b'],
  ['emerald', 'Emerald Scholar', '200 coins', '#dcedc8', '#ffffff', '#2e7d32', '#81c784', '#1b5e20'],
  ['neon', 'Cyber Neon', 'With Premium', '#0d0e18', '#161828', '#00e5ff', '#ff4081', '#e0f7fa'],
  ['velvet', 'Royal Velvet', 'With Premium', '#190d26', '#28183d', '#ffd700', '#ba68c8', '#fff8e7'],
];
const themeShots = {}, sec = $('themes');
for (const [id, name, price, bg, card, main, two, txt] of THEMES) {
  $('themePhone').append(themeShots[id] = pic('home-' + id, 'The home screen in ' + name, id === 'galaxy'));
  const b = el('button'), sw = el('i'), t = el('span', '', name); b.type = 'button'; b.setAttribute('aria-pressed', id === 'galaxy');
  sw.style.cssText = `--a:${main};--b:${two}`; t.append(el('small', '', price)); b.append(sw, t);
  b.onclick = () => {
    for (const x of $('pick').children) x.setAttribute('aria-pressed', x === b);
    for (const k in themeShots) themeShots[k].classList.toggle('show', k === id);
    for (const [k, v] of Object.entries({ '--bg': bg, '--card': card, '--main': main, '--two': two, '--txt': txt })) sec.style.setProperty(k, v);
  };
  $('pick').append(b);
}

// ---- Numbers count up once ----
if (!calm) {
  const seeNum = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) {
    seeNum.unobserve(e.target); const n = +e.target.dataset.n, t0 = performance.now();
    (function tick(t) { const k = Math.min((t - t0) / 1100, 1); e.target.textContent = Math.round(n * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(tick); })(t0);
  } }, { threshold: .4 });
  document.querySelectorAll('[data-n]').forEach(n => seeNum.observe(n));
}

// ---- Rest animations that are off screen ----
const seeMove = new IntersectionObserver(es => { for (const e of es) e.target.classList.toggle('paused', !e.isIntersecting); });
document.querySelectorAll('.hero,.daily').forEach(s => seeMove.observe(s));
}
