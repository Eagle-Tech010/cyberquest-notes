import * as db from './db.js';
import { render, esc } from './md.js';
import { TRACKS, TEMPLATES, WELCOME, EXAMS, PATHS, STARTER_CARDS, CHEATS, SNIPPETS } from './content.js';
import { CODECS, subnet, chmod, hashes, schedule } from './tools.js';
import { LESSONS, MORE_CARDS } from './study.js';
import { REPORT_GUIDE, SAMPLE_REPORT, checkReport, findingBlock, nextFinding } from './report.js';
import { practice, practiceActions, weakest, start as startPractice } from './practice.js';

const view = document.getElementById('view');
const $ = (sel) => view.querySelector(sel);
const $$ = (sel) => [...view.querySelectorAll(sel)];
const LEVELS = ['○ Not started', '◐ Learning', '◑ Practising', '● Confident'];

const NAV = [
  ['home', '🏠', 'Home'], ['notes', '📝', 'Notes'], ['cards', '🃏', 'Cards'], ['practice', '🎯', 'Practice'], ['roadmap', '🗺️', 'Roadmap'],
  ['report', '🧾', 'Reports', true], ['cheats', '📋', 'Cheats', true], ['python', '🐍', 'Python', true], ['tools', '🧰', 'Tools', true], ['settings', '⚙️', 'Settings', true],
];

let toastTimer;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

async function copy(str) {
  try { await navigator.clipboard.writeText(str); toast('Copied'); }
  catch { toast('Could not copy. Select the text instead.'); }
}

const track = (k) => TRACKS[k] || TRACKS.general;
const chip = (k) => `<span class="chip" style="--c:${track(k).color}">${track(k).icon} ${track(k).name}</span>`;
const bar = (pct, color) => `<div class="bar" style="--c:${color}"><i style="width:${pct}%"></i></div>`;
const sortedNotes = () => db.live('notes').sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updated - a.updated);
const dueCards = () => db.live('cards').filter((c) => !c.due || c.due <= db.today());

// ---------- progress ----------
const exam = () => db.getKV('exam', 'v8');
const level = (id) => db.getKV('lvl:' + id, 0);
const secItems = () => EXAMS[exam()].domains.flatMap(([, , topics], d) => topics.map((_, t) => `${exam()}.${d}.${t}`));
const pctOf = (ids) => ids.length ? Math.round(100 * ids.reduce((s, id) => s + level(id), 0) / (3 * ids.length)) : 0;
const pathIds = (k) => PATHS[k].map((_, i) => `${k}.${i}`);

// ---------- home ----------
const daysSince = (date) => Math.round((new Date(db.today()) - new Date(date)) / 86400000);
function backupDue() {
  const last = db.getKV('lastExport', null);
  if (last) return daysSince(last) >= 7 ? `Your last backup was ${daysSince(last)} days ago.` : '';
  const hasWork = db.live('notes').some((n) => n.id !== 'welcome') || db.live('cards').some((c) => !c.id.startsWith('seed-'));
  return hasWork ? 'You have never backed up your notes.' : '';
}
const nextLesson = () => LESSONS.find((l) => !db.getKV('lesson:' + l.id, false));

function coachHTML() {
  const weak = weakest(), due = dueCards().length, lesson = nextLesson(), warn = backupDue();
  const row = (text, button) => `<div class="obj"><span>${text}</span>${button}</div>`;
  return `${warn ? `<section class="card tint" style="--c:var(--amber);margin-bottom:18px"><div class="row spread"><span>💾 <b>${warn}</b></span><button class="btn primary" data-act="export">Back up now</button></div></section>` : ''}
    <section class="card tint" style="--c:var(--lime);margin-bottom:18px"><h2>🧭 Study next</h2>
      ${due ? row(`Review ${Math.min(due, 20)} of your ${due} due cards`, '<a class="btn lvl" href="#cards">Review</a>') : ''}
      ${weak.mastery < 1 ? row(`${esc(weak.name)}: ${weak.tried ? `${weak.right} of ${weak.total} right so far` : 'not practised yet'} (${weak.weight}% of the exam)`, `<button class="btn lvl" data-act="drill-weak" data-d="${weak.d}">Practise</button>`) : ''}
      ${lesson ? row(`Python lesson: ${esc(lesson.title)}`, `<button class="btn lvl" data-act="open-lesson" data-id="${lesson.id}">Start</button>`) : ''}
    </section>`;
}

function home() {
  const week = [...Array(14)].map((_, i) => db.getKV('day:' + db.today(i - 13), 0));
  const peak = Math.max(1, ...week);
  const pct = { secplus: pctOf(secItems()), thm: pctOf(pathIds('thm')), htb: pctOf(pathIds('htb')), python: pctOf(pathIds('python')) };
  const recent = sortedNotes().slice(0, 5);
  view.innerHTML = `
    <section class="card hero">
      <h1>Level up, defender ⚡</h1>
      <div>🔥 ${db.streak()} day streak &nbsp;·&nbsp; 🃏 ${dueCards().length} cards due &nbsp;·&nbsp; 📝 ${db.live('notes').length} ${db.live('notes').length === 1 ? 'note' : 'notes'}</div>
      <div class="row" style="margin-top:14px">
        <button class="btn" data-act="new-note">＋ New note</button>
        <a class="btn" href="#cards">Review cards</a>
        <button class="btn" data-act="focus">⏱️ <span id="timer">${timerLabel()}</span></button>
      </div>
    </section>
    ${coachHTML()}
    <div class="grid stats">
      ${Object.entries(pct).map(([k, p]) => `
        <a class="card tint stat" href="#roadmap" style="--c:${track(k).color};text-decoration:none;color:inherit">
          <span>${track(k).icon} ${track(k).name}</span><b>${p}%</b>${bar(p, track(k).color)}
        </a>`).join('')}
    </div>
    <div class="grid">
      <section class="card">
        <h2>Last 14 days</h2>
        <div class="row" style="align-items:flex-end;flex-wrap:nowrap;gap:4px;height:110px">
          ${week.map((n, i) => `<div title="${db.today(i - 13)}: ${n} actions" style="flex:1;height:${8 + 92 * n / peak}%;border-radius:6px;background:${n ? 'var(--grad)' : 'var(--panel2)'}"></div>`).join('')}
        </div>
        <div class="muted small">Edits and card reviews per day</div>
      </section>
      <section class="card">
        <h2>Recent notes</h2>
        <div class="list">${recent.map(noteItem).join('') || '<p class="muted">No notes yet.</p>'}</div>
      </section>
    </div>`;
}

let focusEnd = 0, focusTick;
function timerLabel() {
  if (!focusEnd) return 'Start 25 min focus';
  const s = Math.max(0, Math.round((focusEnd - Date.now()) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} (tap to stop)`;
}
function toggleFocus() {
  clearInterval(focusTick);
  focusEnd = focusEnd ? 0 : Date.now() + 25 * 60000;
  if (focusEnd) focusTick = setInterval(() => {
    if (Date.now() >= focusEnd) { clearInterval(focusTick); focusEnd = 0; db.logActivity(); toast('🎉 Focus session done. Take a break!'); }
    const el = document.getElementById('timer');
    if (el) el.textContent = timerLabel();
  }, 1000);
  const el = document.getElementById('timer');
  if (el) el.textContent = timerLabel();
}

// ---------- notes ----------
let filter = { q: '', track: 'all' };
let saveTimer, pending = false;
const mode = () => db.getKV('mode', innerWidth > 1100 ? 'split' : 'write');

function noteItem(n, current) {
  return `<a class="item${n.id === current ? ' on' : ''}" style="--c:${track(n.track).color}" href="#notes/${esc(n.id)}">
    <b>${n.pinned ? '📌 ' : ''}${esc(n.title || 'Untitled')}</b>
    <span class="muted small">${track(n.track).icon} ${new Date(n.updated || Date.now()).toLocaleDateString()} ${esc((n.tags || []).map((t) => '#' + t).join(' '))}</span></a>`;
}

function listHTML(current) {
  const q = filter.q.toLowerCase();
  const found = sortedNotes().filter((n) =>
    (filter.track === 'all' || n.track === filter.track) &&
    (!q || `${n.title}\n${n.body}\n${(n.tags || []).join(' ')}`.toLowerCase().includes(q)));
  return found.map((n) => noteItem(n, current)).join('') || '<p class="muted">Nothing here yet.</p>';
}

// Notes are written on every change. Only the activity count waits for a pause in typing.
function flushSave() {
  clearTimeout(saveTimer);
  if (!pending) return;
  pending = false;
  db.logActivity();
}
function queueSave(n) {
  n.updated = Date.now();
  db.put('notes', n).then((ok) => {
    const mark = document.getElementById('saved');
    if (mark) mark.textContent = ok ? '✓ Saved on this device' : '⚠️ Not saved';
  });
  pending = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 2000);
}

function newNote(key = 'blank') {
  const t = TEMPLATES[key];
  const n = { id: db.uid(), title: t.title || '', body: t.body, track: key === 'blank' && filter.track !== 'all' ? filter.track : t.track, tags: [], updated: Date.now() };
  db.put('notes', n);
  db.logActivity();
  location.hash = 'notes/' + n.id;
}

function notes(id) {
  const n = id ? db.state.notes.get(id) : (innerWidth > 800 ? sortedNotes()[0] : null);
  const open = n && !n.deleted;
  view.innerHTML = `
    <div class="notes${id && open ? ' open' : ''}">
      <aside class="side">
        <div class="row spread"><h1>Notes</h1></div>
        <select id="template" aria-label="New note from template">
          <option value="">＋ New note…</option>
          ${Object.entries(TEMPLATES).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join('')}
        </select>
        <input id="search" type="search" placeholder="🔎 Search everything" value="${esc(filter.q)}" style="margin-top:8px">
        <div class="chips">
          ${[['all', { name: 'All', icon: '🌈', color: 'var(--amber)' }], ...Object.entries(TRACKS)].map(([k, t]) =>
            `<button class="chip${filter.track === k ? ' on' : ''}" style="--c:${t.color}" data-act="filter" data-k="${k}" title="${t.name}">${t.icon} ${k === 'all' ? 'All' : ''}</button>`).join('')}
        </div>
        <div class="list" id="list">${listHTML(open ? n.id : null)}</div>
      </aside>
      <section class="main">${open ? editorHTML(n) : '<div class="card"><p>Pick a note, or make a new one.</p></div>'}</section>
    </div>`;

  $('#template').onchange = (e) => e.target.value && newNote(e.target.value);
  $('#search').oninput = (e) => { filter.q = e.target.value; $('#list').innerHTML = listHTML(open ? n.id : null); };
  if (open) bindEditor(n);
}

function backlinksHTML(n) {
  const title = n.title.trim().toLowerCase();
  if (!title) return '';
  const from = sortedNotes().filter((o) => o.id !== n.id && [...o.body.matchAll(/\[\[([^\[\]\n]+)\]\]/g)].some((m) => m[1].trim().toLowerCase() === title));
  return from.length ? `<h2 style="margin-top:16px">🔗 Linked from</h2><div class="chips">${from.map((o) => `<a class="chip" style="--c:${track(o.track).color};color:inherit" href="#notes/${esc(o.id)}">${esc(o.title || 'Untitled')}</a>`).join('')}</div>` : '';
}

// A [[Title]] link opens that note, creating it the first time.
function openLink(title) {
  const wanted = title.trim().toLowerCase();
  let n = db.live('notes').find((x) => x.title.trim().toLowerCase() === wanted);
  if (!n) {
    n = { id: db.uid(), title: title.trim(), body: '', track: 'general', tags: [], updated: Date.now() };
    db.put('notes', n);
    toast('New note created');
  }
  location.replace('#notes/' + n.id);
}

function editorHTML(n) {
  const tools = [['**', 'B'], ['*', 'I'], ['==', '🖍️'], ['`', '</>'], ['h', 'H2'], ['task', '☑︎'], ['code', '{ }'], ['table', '▦'], ['tip', '💡'], ['exam', '🎯'], ['link', '🔗']];
  return `
    <div class="row spread" style="margin-bottom:8px">
      <a class="btn back" href="#notes">← Notes</a>
      <span class="muted small" id="saved" role="status">✓ Saved on this device</span>
      <div class="row">
        <button class="btn" data-act="pin">${n.pinned ? '📌 Pinned' : '📍 Pin'}</button>
        <button class="btn" data-act="make-cards">🃏 Make cards</button>
        <button class="btn" data-act="download-md">⬇︎ .md</button>
        <button class="btn danger" data-act="delete-note">🗑️ Delete</button>
      </div>
    </div>
    <input id="title" class="title-in" placeholder="Title" value="${esc(n.title)}" aria-label="Title">
    <div class="meta">
      <select id="track" aria-label="Track">${Object.entries(TRACKS).map(([k, t]) => `<option value="${k}"${n.track === k ? ' selected' : ''}>${t.icon} ${t.name}</option>`).join('')}</select>
      <input id="tags" placeholder="tags, separated, by commas" value="${esc((n.tags || []).join(', '))}" aria-label="Tags">
    </div>
    <div class="toolbar">
      ${['write', 'split', 'read'].map((m) => `<button class="btn${mode() === m ? ' on' : ''}" data-act="mode" data-m="${m}">${{ write: '✏️ Write', split: '◫ Split', read: '👁 Read' }[m]}</button>`).join('')}
      <span style="width:8px"></span>
      ${tools.map(([k, label]) => `<button class="btn" data-act="insert" data-k="${esc(k)}">${esc(label)}</button>`).join('')}
      <label class="btn">🖼️<input id="image" type="file" accept="image/*" hidden></label>
    </div>
    ${n.track === 'report' ? `<div class="row" style="margin-bottom:8px">
      <button class="btn" data-act="add-finding">➕ Add finding</button>
      <button class="btn primary" data-act="check-report">✅ Check report</button>
      <button class="btn" data-act="print-note">🖨️ Print / PDF</button>
    </div><div id="check" role="status"></div>` : ''}
    <div class="panes" data-mode="${mode()}">
      <textarea id="body" placeholder="Start writing…" aria-label="Note body">${esc(n.body)}</textarea>
      <article class="md card" id="preview">${render(n.body, db.state.images)}</article>
    </div>
    ${backlinksHTML(n)}`;
}

function bindEditor(n) {
  const body = $('#body');
  const refresh = () => { $('#preview').innerHTML = render(n.body, db.state.images); };
  const changed = () => { queueSave(n); const l = $('#list'); if (l) l.innerHTML = listHTML(n.id); };
  $('#title').oninput = (e) => { n.title = e.target.value; changed(); };
  $('#track').onchange = (e) => { n.track = e.target.value; changed(); route(); };
  $('#tags').oninput = (e) => { n.tags = e.target.value.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean); changed(); };
  body.oninput = () => { n.body = body.value; refresh(); changed(); };
  body.onkeydown = (e) => {
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); body.setRangeText('    ', body.selectionStart, body.selectionEnd, 'end'); body.oninput(); }
  };
  body.onpaste = (e) => {
    const file = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'));
    if (file) { e.preventDefault(); addImage(file, body); }
  };
  $('#image').onchange = (e) => e.target.files[0] && addImage(e.target.files[0], body);
  $('#preview').onchange = (e) => {
    const line = e.target.dataset.line;
    if (line === undefined) return;
    const lines = n.body.split('\n');
    lines[line] = lines[line].replace(/\[( |x|X)\]/, e.target.checked ? '[x]' : '[ ]');
    n.body = body.value = lines.join('\n');
    changed();
  };
}

// Images are shrunk before saving so screenshots do not fill up the phone.
async function addImage(file, body) {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * scale), height: Math.round(bmp.height * scale) });
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    let data = canvas.toDataURL('image/png');
    if (data.length > 600000) data = canvas.toDataURL('image/jpeg', 0.85);
    const id = db.uid();
    await db.put('images', { id, data, updated: Date.now() });
    body.setRangeText(`\n![screenshot](img:${id})\n`, body.selectionStart, body.selectionEnd, 'end');
    body.oninput();
  } catch { toast('Could not read that image'); }
}

function insert(kind) {
  const body = $('#body');
  const { selectionStart: a, selectionEnd: b } = body;
  const sel = body.value.slice(a, b);
  const blocks = {
    h: `\n## ${sel || 'Heading'}\n`, task: `\n- [ ] ${sel || 'To do'}\n`, code: `\n\`\`\`python\n${sel}\n\`\`\`\n`,
    table: '\n| Column | Column |\n|--------|--------|\n|        |        |\n',
    link: `[[${sel || 'Note title'}]]`, tip: `\n> [!TIP] ${sel}\n`, exam: `\n> [!EXAM] ${sel}\n`,
  };
  body.setRangeText(blocks[kind] ?? `${kind}${sel || 'text'}${kind}`, a, b, 'end');
  body.focus();
  body.oninput();
}

function makeCards(n) {
  const pairs = n.body.replace(/```[\s\S]*?```/g, '').split('\n')
    .map((l) => l.match(/^(?:[-*] )?(.+?)\s+::\s+(.+)$/)).filter(Boolean);
  if (!pairs.length) return toast('Add lines like:  question :: answer');
  for (const [, front, back] of pairs) {
    // Same note and question gives the same id, so pressing twice updates instead of duplicating.
    let h = 0;
    for (const c of front) h = (h * 31 + c.codePointAt(0)) | 0;
    const id = `n-${n.id}-${(h >>> 0).toString(36)}`;
    const old = db.state.cards.get(id);
    db.put('cards', { interval: 0, ease: 2.5, due: '', ...(old?.deleted ? {} : old), id, deck: track(n.track).name, front, back, updated: Date.now() });
  }
  toast(`${pairs.length} card${pairs.length > 1 ? 's' : ''} ready to review`);
}

// ---------- pentest reports ----------
let reportTab = 'guide';

function reports() {
  const mine = sortedNotes().filter((n) => n.track === 'report');
  view.innerHTML = `<h1>🧾 Report writing</h1>
    <p class="muted">Learn to turn a lab into a professional penetration test report.</p>
    <section class="card tint" style="--c:var(--amber);margin-bottom:14px">
      <div class="row spread"><b>Practise on your last room or machine</b><button class="btn primary" data-act="new-report">✍️ Start a practice report</button></div>
      ${mine.length ? `<div class="list" style="margin-top:12px;max-height:220px">${mine.map((n) => noteItem(n)).join('')}</div>` : ''}
    </section>
    <div class="row" style="margin-bottom:12px">${[['guide', '📖 Guide'], ['sample', '🔍 Sample report']].map(([k, l]) => `<button class="btn${reportTab === k ? ' on' : ''}" data-act="report-tab" data-k="${k}">${l}</button>`).join('')}</div>
    <article class="md card" id="doc">${render(reportTab === 'guide' ? REPORT_GUIDE : SAMPLE_REPORT)}</article>`;
  // The checklist in the guide is for reading; tick the copy inside your own report.
  $$('#doc input[type=checkbox]').forEach((box) => { box.disabled = true; });
}

function addFinding() {
  const n = currentNote(), body = $('#body');
  const number = nextFinding(n.body);
  const at = n.body.search(/^## Remediation roadmap/m);
  const block = findingBlock(number) + '\n';
  n.body = body.value = at < 0 ? `${n.body.trimEnd()}\n\n${block}` : n.body.slice(0, at) + block + n.body.slice(at);
  body.oninput();
  toast(`F-${String(number).padStart(2, '0')} added. Add it to the findings summary too.`);
}

// Printing uses a clean copy of the note, so the app's menus are left off the page.
function printNote() {
  const n = currentNote();
  document.getElementById('print')?.remove();
  const page = Object.assign(document.createElement('article'), { id: 'print', className: 'md' });
  page.innerHTML = `<h1>${esc(n.title || 'Untitled')}</h1>${render(n.body, db.state.images)}`;
  document.body.append(page);
  print();
}

// ---------- flashcards ----------
let study = { deck: 'all', shown: false, mode: 'review', quiz: null, score: [0, 0] };
const inDeck = (c) => study.deck === 'all' || c.deck === study.deck;
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

function cards() {
  const all = db.live('cards');
  const decks = [...new Set(all.map((c) => c.deck))].sort();
  const queue = dueCards().filter(inDeck).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
  let main;
  if (study.mode === 'review') {
    const c = queue[0];
    main = c ? `
      <div class="muted small">${queue.length} due · ${esc(c.deck)}</div>
      <button class="card flash" data-act="flip" data-id="${esc(c.id)}">${esc(c.front)}${study.shown ? `<div class="ans">${esc(c.back)}</div>` : '<div class="muted small" style="margin-top:18px">Tap to reveal</div>'}</button>
      <div class="row" style="justify-content:center;margin-top:12px">${study.shown ? `
        <button class="btn danger" data-act="grade" data-g="0" data-id="${esc(c.id)}">😵 Again</button>
        <button class="btn" data-act="grade" data-g="1" data-id="${esc(c.id)}">🙂 Good</button>
        <button class="btn primary" data-act="grade" data-g="2" data-id="${esc(c.id)}">😎 Easy</button>
        <button class="btn" data-act="delete-card" data-id="${esc(c.id)}">🗑️</button>` : ''}</div>`
      : '<div class="card flash">🎉 All caught up!<div class="muted small">Try a quiz, or come back tomorrow.</div></div>';
  } else {
    main = quizHTML(all.filter(inDeck));
  }
  view.innerHTML = `
    <h1>Flashcards</h1>
    <div class="chips">
      ${['all', ...decks].map((d) => `<button class="chip${study.deck === d ? ' on' : ''}" data-act="deck" data-d="${esc(d)}">${d === 'all' ? '🌈 All decks' : esc(d)}</button>`).join('')}
    </div>
    <div class="row" style="margin-bottom:12px">
      <button class="btn${study.mode === 'review' ? ' on' : ''}" data-act="study" data-m="review">🔁 Review</button>
      <button class="btn${study.mode === 'quiz' ? ' on' : ''}" data-act="study" data-m="quiz">🎮 Quiz</button>
    </div>
    ${main}
    <details class="card" style="margin-top:20px">
      <summary><b>＋ Add a card</b></summary>
      <label class="field">Deck<input id="c-deck" value="${esc(study.deck === 'all' ? 'Security+' : study.deck)}"></label>
      <label class="field">Question<textarea id="c-front" rows="2"></textarea></label>
      <label class="field">Answer<textarea id="c-back" rows="2"></textarea></label>
      <button class="btn primary" data-act="add-card">Save card</button>
    </details>`;
}

function quizHTML(pool) {
  if (new Set(pool.map((c) => c.back)).size < 4) return '<div class="card">A quiz needs at least 4 different answers in this deck.</div>';
  if (!study.quiz || !pool.some((c) => c.id === study.quiz.id)) {
    const c = shuffle(pool)[0];
    const wrong = shuffle([...new Set(pool.filter((x) => x.deck === c.deck && x.back !== c.back).map((x) => x.back))]);
    const extra = shuffle([...new Set(pool.filter((x) => x.back !== c.back && !wrong.includes(x.back)).map((x) => x.back))]);
    study.quiz = { id: c.id, front: c.front, back: c.back, options: shuffle([c.back, ...[...wrong, ...extra].slice(0, 3)]), picked: null };
  }
  const q = study.quiz;
  return `<div class="muted small">Score ${study.score[0]} / ${study.score[1]}</div>
    <div class="card"><h2>${esc(q.front)}</h2>
    ${q.options.map((o, i) => `<button class="btn choice${q.picked !== null && o === q.back ? ' right' : q.picked === i ? ' wrong' : ''}" data-act="answer" data-i="${i}"${q.picked !== null ? ' disabled' : ''}>${esc(o)}</button>`).join('')}
    ${q.picked !== null ? '<button class="btn primary" data-act="next-q">Next question →</button>' : ''}</div>`;
}

// ---------- roadmap ----------
const openDomains = new Set([0]);
const lvlBtn = (id) => `<button class="btn lvl small" data-act="level" data-id="${id}" data-l="${level(id)}">${LEVELS[level(id)]}</button>`;

function roadmap() {
  const ex = EXAMS[exam()];
  view.innerHTML = `
    <h1>Roadmap</h1>
    <p class="muted">Tap a status to move it along. Your percentages update on Home.</p>
    <div class="row">${Object.entries(EXAMS).map(([k, e]) => `<button class="btn${exam() === k ? ' on' : ''}" data-act="exam" data-k="${k}">Security+ ${e.name}</button>`).join('')}</div>
    <p class="small">${esc(ex.note)}</p>
    ${bar(pctOf(secItems()), 'var(--pink)')}
    ${ex.domains.map(([name, weight, topics], d) => {
      const ids = topics.map((_, t) => `${exam()}.${d}.${t}`);
      return `<details class="card dom tint" style="--c:${['var(--violet)', 'var(--pink)', 'var(--cyan)', 'var(--lime)', 'var(--amber)'][d]}" data-d="${d}"${openDomains.has(d) ? ' open' : ''}>
        <summary>${d + 1}. ${esc(name)} <span class="chip">${weight}% of exam</span> <span class="muted">${pctOf(ids)}% ready</span></summary>
        ${topics.map((t, i) => `<div class="obj"><span>${esc(t)}</span>${lvlBtn(ids[i])}</div>`).join('')}
      </details>`;
    }).join('')}
    <div class="grid" style="margin-top:18px;align-items:start">
      ${Object.entries(PATHS).map(([k, steps]) => `<section class="card tint" style="--c:${track(k).color}">
        <h2>${track(k).icon} ${track(k).name}</h2>${bar(pctOf(pathIds(k)), track(k).color)}
        ${steps.map((s, i) => `<div class="obj"><span>${esc(s)}</span>${lvlBtn(`${k}.${i}`)}</div>`).join('')}
      </section>`).join('')}
    </div>`;
  $$('details.dom').forEach((el) => { el.ontoggle = () => openDomains[el.open ? 'add' : 'delete'](+el.dataset.d); });
}

// ---------- cheat sheets ----------
function cheats() {
  const draw = (q) => CHEATS.map(([name, rows]) => {
    const hit = rows.filter((r) => (name + ' ' + r.join(' ')).toLowerCase().includes(q.toLowerCase()));
    return hit.length ? `<section class="card cheat"><h2>${name}</h2><table>${hit.map(([c, d]) => `<tr><td data-act="copy-cell" title="Tap to copy">${esc(c)}</td><td>${esc(d)}</td></tr>`).join('')}</table></section>` : '';
  }).join('') || '<p class="muted">No match.</p>';
  view.innerHTML = `<h1>Cheat sheets</h1><p class="muted">Tap a command to copy it. Use them only on systems you own or are allowed to test.</p>
    <input id="q" type="search" placeholder="🔎 Filter, e.g. smb or find" style="margin-bottom:14px">
    <div class="grid" id="sheets" style="align-items:start">${draw('')}</div>`;
  $('#q').oninput = (e) => { $('#sheets').innerHTML = draw(e.target.value); };
}

// ---------- python lab ----------
let worker, pyReady = false, running = false, pyOutput = 'Press Run.';
let pyTab = 'lessons', lessonId = null, checking = null;
function setOutput(str) { pyOutput = str; const o = document.getElementById('out'); if (o) o.textContent = str; }
function setRunning(on) {
  running = on;
  const run = document.getElementById('run'), stop = document.getElementById('stop');
  if (run) { run.disabled = on; stop.disabled = !on; }
}
function stopPython(msg) {
  worker?.terminate();
  worker = null;
  pyReady = false;
  setRunning(false);
  setOutput(msg);
}
function runPython() {
  const code = $('#code').value;
  const lesson = pyTab === 'lessons' ? LESSONS.find((l) => l.id === lessonId) : null;
  checking = lesson?.id ?? null;
  if (!worker) {
    worker = new Worker('js/pyworker.js');
    worker.onmessage = ({ data }) => {
      if (data.type === 'ready') { if (!pyReady) setOutput(''); pyReady = true; }
      else if (data.type === 'out') setOutput(pyOutput + data.text + '\n');
      else if (data.type === 'done') {
        if (checking) {
          db.setKV('lesson:' + checking, true);
          setOutput(pyOutput + '\n✅ Correct! Lesson complete.');
          document.querySelector(`[data-act=lesson][data-id="${checking}"]`)?.classList.add('done');
        } else if (!pyOutput) setOutput('(finished with no output)');
        setRunning(false);
        db.logActivity();
      }
      else if (data.type === 'hint') { setOutput(pyOutput + '\n🤔 Not yet: ' + data.text); setRunning(false); }
      else if (data.type === 'error') { setOutput(pyOutput + data.text); setRunning(false); }
      else if (data.type === 'load-failed') stopPython('Could not load Python. Connect to the internet once so it can download, then it works offline.');
    };
  }
  setRunning(true);
  setOutput(pyReady ? '' : 'Loading Python (first time downloads about 10 MB)…\n');
  worker.postMessage({ code, check: lesson?.check });
}

function python() {
  lessonId ||= (nextLesson() || LESSONS[0]).id;
  const lesson = pyTab === 'lessons' ? LESSONS.find((l) => l.id === lessonId) : null;
  const key = lesson ? 'lesson-code:' + lesson.id : 'code';
  const code = db.getKV(key, lesson ? lesson.starter : SNIPPETS['Hello & loops']);
  view.innerHTML = `<h1>🐍 Python lab</h1>
    <p class="muted">Real Python running inside the app. The first run needs internet.</p>
    <div class="row">${[['lessons', '🎓 Lessons'], ['play', '🧪 Playground']].map(([k, l]) => `<button class="btn${pyTab === k ? ' on' : ''}" data-act="py-tab" data-k="${k}">${l}</button>`).join('')}</div>
    ${lesson ? `<div class="chips">${LESSONS.map((l, i) => `<button class="chip${l.id === lesson.id ? ' on' : ''}${db.getKV('lesson:' + l.id, false) ? ' done' : ''}" style="--c:var(--cyan)" data-act="lesson" data-id="${l.id}" title="${esc(l.title)}">${i + 1}</button>`).join('')}</div>
      <section class="card md"><h2>${esc(lesson.title)}</h2>${render(lesson.text)}<div class="callout" style="--c:var(--pink)"><strong class="ct">🎯 Your task</strong>${render(lesson.task)}</div></section>`
    : `<select id="snip" aria-label="Examples" style="margin-top:10px"><option value="">Load an example…</option>${Object.keys(SNIPPETS).map((k) => `<option>${esc(k)}</option>`).join('')}</select>`}
    <textarea id="code" class="editor" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" style="margin:10px 0" aria-label="Python code">${esc(code)}</textarea>
    <div class="row">
      <button class="btn primary" id="run" data-act="run">${lesson ? '▶ Run and check' : '▶ Run'}</button>
      <button class="btn" id="stop" data-act="stop">■ Stop</button>
      ${lesson ? '<button class="btn" data-act="solution">👀 Show solution</button><button class="btn" data-act="reset-lesson">↺ Start over</button>' : '<button class="btn" data-act="code-to-note">📝 Save as note</button>'}
      <span class="muted small">input() is not supported here.</span>
    </div>
    <pre class="out" id="out"></pre>`;
  setOutput(pyOutput);
  setRunning(running);
  const ed = $('#code');
  ed.oninput = () => db.setKV(key, ed.value);
  ed.onkeydown = (e) => {
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ed.setRangeText('    ', ed.selectionStart, ed.selectionEnd, 'end'); ed.oninput(); }
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (!running) runPython(); }
  };
  if (!lesson) $('#snip').onchange = (e) => {
    if (!e.target.value) return;
    const custom = ed.value.trim() && !Object.values(SNIPPETS).includes(ed.value);
    if (!custom || confirm('Replace your current code with this example?')) { ed.value = SNIPPETS[e.target.value]; ed.oninput(); }
    e.target.value = '';
  };
}

// Switching lesson or tab stops any program still running, so its result is not credited elsewhere.
function showPython(tab, id) {
  if (running) stopPython('');
  pyTab = tab;
  if (id) lessonId = id;
  pyOutput = 'Press Run.';
  python();
}

// ---------- tools ----------
const table = (rows) => `<div class="cheat"><table>${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="mono">${esc(v)}</td></tr>`).join('')}</table></div>`;

function tools() {
  view.innerHTML = `<h1>🧰 Study tools</h1><div class="grid" style="align-items:start">
    <section class="card tint" style="--c:var(--violet)"><h2>Encode / decode</h2>
      <select id="codec">${Object.keys(CODECS).map((k) => `<option>${k}</option>`).join('')}</select>
      <textarea id="enc-in" rows="3" placeholder="Input" style="margin:8px 0" autocapitalize="off"></textarea>
      <div class="row"><button class="btn" data-act="codec" data-i="0">Encode</button><button class="btn" data-act="codec" data-i="1">Decode</button></div>
      <pre class="out" id="enc-out"></pre></section>
    <section class="card tint" style="--c:var(--cyan)"><h2>Subnet calculator</h2>
      <input id="cidr" value="192.168.1.10/24"><div id="cidr-out"></div></section>
    <section class="card tint" style="--c:var(--lime)"><h2>chmod decoder</h2>
      <input id="perm" value="755" inputmode="numeric" maxlength="3"><div id="perm-out"></div></section>
    <section class="card tint" style="--c:var(--pink)"><h2>Hash text</h2>
      <input id="hash-in" placeholder="Type something" autocapitalize="off"><div id="hash-out"></div></section>
  </div>`;
  const live = (input, out, fn) => {
    let turn = 0;
    const go = async () => {
      const mine = ++turn;
      let html;
      try { html = table(await fn($(input).value)); } catch (e) { html = `<p class="muted">${esc(e.message)}</p>`; }
      if (mine === turn && $(out)) $(out).innerHTML = html;
    };
    $(input).oninput = go;
    go();
  };
  live('#cidr', '#cidr-out', subnet);
  live('#perm', '#perm-out', chmod);
  live('#hash-in', '#hash-out', hashes);
}

// ---------- settings / more ----------
function settings() {
  view.innerHTML = `<h1>⚙️ Settings</h1>
    <div class="grid mobile-links">
      ${NAV.filter((n) => n[3] && n[0] !== 'settings').map(([k, i, l]) => `<a class="btn" href="#${k}">${i} ${l}</a>`).join('')}
    </div>
    <section class="card"><h2>Backup and move between devices</h2>
      <p>Your Mac and iPhone each keep their own copy. To bring them together, export on one, send the file over (AirDrop works), and import on the other. Newer edits win.</p>
      <div class="row">
        <button class="btn primary" data-act="export">⬆︎ Export backup</button>
        <label class="btn">⬇︎ Import backup<input id="import" type="file" accept=".json,application/json" hidden></label>
      </div>
      <p class="muted small">Last export: ${esc(db.getKV('lastExport', 'never'))}. Backups are not encrypted, so never store real passwords in notes.</p>
    </section>
    <section class="card" style="margin-top:14px"><h2>Appearance</h2>
      <button class="btn" data-act="theme">Switch ${document.documentElement.dataset.theme === 'light' ? '🌙 dark' : '☀️ light'} mode</button>
    </section>`;
  $('#import').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try { const n = await db.importData(await file.text()); applyTheme(); settings(); toast(`Imported ${n} changes`); }
    catch (err) { toast('Import failed: ' + err.message); }
  };
}

async function saveFile(name, content, type) {
  const file = new File([content], name, { type });
  // iPhone: the share sheet offers AirDrop and Save to Files.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch { return false; }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}

function applyTheme() {
  document.documentElement.dataset.theme = db.getKV('theme', 'dark');
}

// ---------- actions ----------
const currentNote = () => db.state.notes.get(location.hash.split('/')[1]) || sortedNotes()[0];

const ACTIONS = {
  ...practiceActions,
  'new-report': () => newNote('report'),
  'report-tab': (el) => { reportTab = el.dataset.k; reports(); },
  'add-finding': addFinding,
  'print-note': printNote,
  'check-report': () => {
    const results = checkReport(currentNote().body);
    const left = results.filter(([ok]) => !ok).length;
    $('#check').innerHTML = `<div class="card" style="margin-bottom:8px"><b>${left ? `${left} thing${left > 1 ? 's' : ''} to improve` : '🎉 Structure looks complete'}</b>
      ${results.map(([ok, text]) => `<div class="small">${ok ? '✅' : '❌'} ${esc(text)}</div>`).join('')}
      <div class="muted small">This checks structure only. Read it through for accuracy yourself.</div></div>`;
  },
  'drill-weak': (el) => { startPractice('domain', +el.dataset.d); location.hash = 'practice'; },
  'open-lesson': (el) => { pyTab = 'lessons'; lessonId = el.dataset.id; pyOutput = 'Press Run.'; location.hash = 'python'; },
  'py-tab': (el) => showPython(el.dataset.k),
  lesson: (el) => showPython('lessons', el.dataset.id),
  solution: () => {
    if (!confirm('Replace your code with the solution? Try the task first if you can.')) return;
    const l = LESSONS.find((x) => x.id === lessonId);
    $('#code').value = l.solution;
    $('#code').oninput();
  },
  'reset-lesson': () => {
    if (!confirm('Throw away your code for this lesson?')) return;
    db.setKV('lesson-code:' + lessonId, LESSONS.find((x) => x.id === lessonId).starter);
    showPython('lessons');
  },
  copy: (el) => copy(el.parentElement.querySelector('code').textContent),
  'copy-cell': (el) => copy(el.textContent),
  'new-note': () => newNote(),
  focus: toggleFocus,
  filter: (el) => { filter.track = el.dataset.k; route(); },
  mode: (el) => { db.setKV('mode', el.dataset.m); flushSave(); route(); },
  insert: (el) => insert(el.dataset.k),
  pin: () => { const n = currentNote(); n.pinned = !n.pinned; queueSave(n); flushSave(); route(); },
  'make-cards': () => makeCards(currentNote()),
  'download-md': () => { const n = currentNote(); saveFile(`${(n.title || 'note').replace(/[^\w -]/g, '')}.md`, `# ${n.title}\n\n${n.body}`, 'text/markdown'); },
  'delete-note': () => {
    const n = currentNote();
    if (!confirm(`Delete "${n.title || 'Untitled'}"? This cannot be undone.`)) return;
    clearTimeout(saveTimer);
    pending = false;
    db.remove('notes', n.id);
    if (location.hash === '#notes') route(); else location.hash = 'notes';
  },
  deck: (el) => { study = { ...study, deck: el.dataset.d, shown: false, quiz: null }; cards(); },
  study: (el) => { study.mode = el.dataset.m; study.shown = false; cards(); },
  flip: () => { study.shown = !study.shown; cards(); },
  grade: (el) => {
    const c = db.state.cards.get(el.dataset.id);
    const next = schedule(c, +el.dataset.g);
    db.put('cards', { ...c, ...next, due: db.today(next.interval), updated: Date.now() });
    db.logActivity();
    study.shown = false;
    cards();
  },
  'delete-card': (el) => { if (confirm('Delete this card?')) { db.remove('cards', el.dataset.id); study.shown = false; cards(); } },
  'add-card': () => {
    const deck = $('#c-deck').value.trim(), front = $('#c-front').value.trim(), back = $('#c-back').value.trim();
    if (!deck || !front || !back) return toast('Fill in deck, question and answer');
    db.put('cards', { id: db.uid(), deck, front, back, interval: 0, ease: 2.5, due: '', updated: Date.now() });
    db.logActivity();
    toast('Card saved');
    cards();
  },
  answer: (el) => {
    const q = study.quiz;
    q.picked = +el.dataset.i;
    study.score[1]++;
    if (q.options[q.picked] === q.back) study.score[0]++;
    db.logActivity();
    cards();
  },
  'next-q': () => { study.quiz = null; cards(); },
  exam: (el) => { db.setKV('exam', el.dataset.k); roadmap(); },
  level: (el) => { db.setKV('lvl:' + el.dataset.id, (level(el.dataset.id) + 1) % 4); db.logActivity(); const y = scrollY; roadmap(); scrollTo(0, y); },
  run: runPython,
  stop: () => stopPython('Stopped.'),
  'code-to-note': () => {
    const n = { id: db.uid(), title: 'Python experiment', track: 'python', tags: [], updated: Date.now(), body: `## Code\n\`\`\`python\n${$('#code').value.trimEnd()}\n\`\`\`\n\n## What I learned\n\n` };
    db.put('notes', n);
    location.hash = 'notes/' + n.id;
  },
  codec: (el) => {
    let out;
    try { out = CODECS[$('#codec').value][+el.dataset.i]($('#enc-in').value); } catch (e) { out = '⚠️ ' + e.message; }
    $('#enc-out').textContent = out;
  },
  export: async () => {
    if (await saveFile(`cyberquest-${db.today()}.json`, db.exportData(), 'application/json')) { await db.setKV('lastExport', db.today()); route(); toast('Backup saved'); }
  },
  theme: () => { db.setKV('theme', document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'); applyTheme(); settings(); },
};

view.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el) ACTIONS[el.dataset.act]?.(el);
});

// ---------- router ----------
const VIEWS = { home, notes, cards, practice: () => practice(view), report: reports, roadmap, cheats, python, tools, settings };

function route() {
  flushSave();
  document.getElementById('print')?.remove();
  const [name, id] = location.hash.slice(1).split('/');
  if (name === 'link' && id) {
    try { return openLink(decodeURIComponent(id)); } catch { /* malformed link: fall through to Home */ }
  }
  const key = VIEWS[name] ? name : 'home';
  const nav = document.getElementById('nav');
  nav.innerHTML = '<div class="brand">⚡ <span class="grad">CyberQuest</span></div>' +
    NAV.map(([k, i, l, extra]) => `<a href="#${k}" class="${k === key ? 'on' : ''}${extra ? ' extra' : ''}"><span class="ico">${i}</span>${l}</a>`).join('') +
    `<a href="#settings" class="mobile-only${['report', 'cheats', 'python', 'tools', 'settings'].includes(key) ? ' on' : ''}"><span class="ico">☰</span>More</a>`;
  VIEWS[key](id);
}

async function start() {
  try { await db.open(); }
  catch (e) { view.innerHTML = `<div class="card"><h2>Storage is unavailable</h2><p>${esc(e.message)}</p><p>Private browsing can block it.</p></div>`; return; }
  // First launch: seed with updated=0 so imported copies from another device always win.
  // Starter cards are added whenever missing, so app updates can bring new ones. Deleted cards stay deleted.
  for (const c of [...STARTER_CARDS, ...MORE_CARDS]) if (!db.state.cards.has(c.id)) await db.put('cards', c);
  if (!db.state.kv.has('seeded')) {
    await db.put('notes', { id: 'welcome', title: '👋 Start here', body: WELCOME, track: 'general', tags: ['welcome'], pinned: true, updated: 0 });
    await db.put('kv', { id: 'seeded', value: true, updated: 0 });
  }
  applyTheme();
  addEventListener('hashchange', () => { route(); scrollTo(0, 0); });
  addEventListener('pagehide', flushSave);
  // Redraw when another tab changes a note, so this tab edits the newest copy.
  db.onExternalChange((store) => { if (store === 'notes' && location.hash.startsWith('#notes')) route(); });
  document.addEventListener('visibilitychange', () => document.hidden && flushSave());
  route();
  navigator.storage?.persist?.();
  navigator.serviceWorker?.register('sw.js').catch(() => toast('Offline mode is unavailable here'));
}

start();
