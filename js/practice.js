// Practice exams, port and subnet drills, and the "what to study next" scoring.
import * as db from './db.js';
import { esc } from './md.js';
import { EXAMS } from './content.js';
import { QUESTIONS, PORTS } from './study.js';
import { subnet } from './tools.js';

const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const domains = () => EXAMS[db.getKV('exam', 'v8')].domains;
const stat = (id) => db.getKV('q:' + id, null);

export function domainStats() {
  return domains().map(([name, weight], d) => {
    const all = QUESTIONS.filter((q) => q.domain === d);
    const tried = all.filter((q) => stat(q.id));
    const right = tried.filter((q) => stat(q.id).last).length;
    return { d, name, weight, total: all.length, tried: tried.length, right, mastery: right / all.length };
  });
}
// Heavier exam domains with lower mastery come first.
export const weakest = () => domainStats().sort((a, b) => b.weight * (1 - b.mastery) - a.weight * (1 - a.mastery))[0];

let run = null, drill = null, tick, host;
const score = { ports: [0, 0], subnet: [0, 0] };

// Spread questions across domains in proportion to the exam weights.
function weighted(count) {
  const pools = domains().map((_, d) => shuffle(QUESTIONS.filter((q) => q.domain === d)));
  const picked = domains().flatMap(([, w], d) => pools[d].splice(0, Math.round(count * w / 100)));
  const rest = shuffle(pools.flat());
  return shuffle(picked.concat(rest).slice(0, count));
}

export function start(kind, domain) {
  const list = kind === 'domain' ? shuffle(QUESTIONS.filter((q) => q.domain === domain))
    : weighted(kind === 'timed' ? 30 : 10);
  drill = null;
  run = {
    list: list.map((q) => ({ ...q, options: shuffle(q.options), picked: null })),
    at: 0, timed: kind === 'timed', done: false, end: kind === 'timed' ? Date.now() + list.length * 60000 : 0,
  };
}

function record(item) {
  const old = stat(item.id) || { right: 0, wrong: 0 };
  const ok = item.picked === item.right;
  db.setKV('q:' + item.id, { right: old.right + (ok ? 1 : 0), wrong: old.wrong + (ok ? 0 : 1), last: ok });
}

function finish() {
  if (!run || run.done) return;
  run.done = true;
  clearInterval(tick);
  // In a timed exam answers are only saved at the end; unanswered ones count as wrong.
  if (run.timed) {
    run.list.forEach(record);
    db.setKV('result:' + Date.now(), { right: run.list.filter((q) => q.picked === q.right).length, total: run.list.length });
  }
  db.logActivity();
}

const clock = () => {
  const s = Math.max(0, Math.round((run.end - Date.now()) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const review = (q) => `<div class="card" style="margin-bottom:10px">
  <b>${q.picked === q.right ? '✅' : '❌'} ${esc(q.q)}</b>
  <div>Answer: <b>${esc(q.right)}</b></div>
  ${q.picked && q.picked !== q.right ? `<div class="muted">You chose: ${esc(q.picked)}</div>` : ''}
  <div class="small">${esc(q.why)}</div></div>`;

function runHTML() {
  if (run.done) {
    const right = run.list.filter((q) => q.picked === q.right).length;
    const pct = Math.round(100 * right / run.list.length);
    return `<section class="card hero"><h1>${pct}% ${pct >= 80 ? '🎉' : '💪'}</h1><div>${right} of ${run.list.length} correct. This is a study score, not CompTIA's 100–900 scale.</div>
      <div class="row" style="margin-top:12px"><button class="btn" data-act="p-close">Back to practice</button></div></section>
      ${run.list.map(review).join('')}`;
  }
  const q = run.list[run.at];
  const shown = !run.timed && q.picked !== null;
  const last = run.at === run.list.length - 1;
  return `<div class="row spread"><span class="muted">Question ${run.at + 1} of ${run.list.length} · ${esc(domains()[q.domain][0])}</span>
      ${run.timed ? `<span class="chip">⏱️ <span id="p-clock">${clock()}</span></span>` : ''}</div>
    <div class="bar" style="--c:var(--pink)"><i style="width:${100 * run.at / run.list.length}%"></i></div>
    <div class="card"><h2>${esc(q.q)}</h2>
      ${q.options.map((o, i) => `<button class="btn choice${shown && o === q.right ? ' right' : shown && o === q.picked ? ' wrong' : !shown && o === q.picked ? ' on' : ''}" data-act="p-answer" data-i="${i}"${shown ? ' disabled' : ''}>${esc(o)}</button>`).join('')}
      ${shown ? `<div class="callout" style="--c:var(--cyan)">${esc(q.why)}</div>` : ''}
      <div class="row spread">
        <button class="btn danger" data-act="p-close">Quit</button>
        <div class="row">
          ${run.timed && run.at > 0 ? '<button class="btn" data-act="p-prev">← Back</button>' : ''}
          ${run.timed || shown ? `<button class="btn primary" data-act="p-next">${last ? 'Finish' : 'Next →'}</button>` : ''}
        </div>
      </div></div>`;
}

function newDrill(kind) {
  run = null;
  if (kind === 'ports') {
    const [name, port] = pick(PORTS);
    const others = shuffle(PORTS.filter((p) => p[1] !== port)).slice(0, 3).map((p) => String(p[1]));
    drill = { kind, q: `Which port does ${name} use by default?`, right: String(port), options: shuffle([String(port), ...others]), picked: null };
  } else {
    const bits = 24 + Math.floor(Math.random() * 7);
    const ip = `192.168.${Math.floor(Math.random() * 256)}.${1 + Math.floor(Math.random() * 254)}`;
    const info = Object.fromEntries(subnet(`${ip}/${bits}`));
    const what = pick(['Network', 'Broadcast', 'Usable hosts', 'Subnet mask']);
    const wrong = new Set();
    // Wrong answers come from neighbouring prefix lengths and neighbouring blocks.
    for (const b of shuffle([24, 25, 26, 27, 28, 29, 30])) {
      const v = Object.fromEntries(subnet(`${ip}/${b}`))[what];
      if (v !== info[what]) wrong.add(v);
    }
    // Some blocks give too few different values that way, so top up with near-miss addresses.
    for (const off of [1, -1, 2, -2]) {
      if (wrong.size >= 3) break;
      const near = info[what].replace(/\d+$/, (n) => String((+n + off + 256) % 256));
      if (near !== info[what]) wrong.add(near);
    }
    const label = what === 'Usable hosts' ? 'number of usable hosts' : `${what.toLowerCase()}${what === 'Subnet mask' ? '' : ' address'}`;
    drill = { kind, q: `For ${ip}/${bits}, what is the ${label}?`, right: info[what], options: shuffle([info[what], ...[...wrong].slice(0, 3)]), picked: null };
  }
}

function drillHTML() {
  const [r, n] = score[drill.kind];
  const done = drill.picked !== null;
  return `<div class="muted small">Score ${r} / ${n}</div><div class="card"><h2>${esc(drill.q)}</h2>
    ${drill.options.map((o, i) => `<button class="btn choice mono${done && o === drill.right ? ' right' : done && o === drill.picked ? ' wrong' : ''}" data-act="p-drill-answer" data-i="${i}"${done ? ' disabled' : ''}>${esc(o)}</button>`).join('')}
    <div class="row spread"><button class="btn" data-act="p-close">Back</button>${done ? `<button class="btn primary" data-act="p-drill" data-k="${drill.kind}">Next →</button>` : ''}</div></div>`;
}

function menuHTML() {
  const results = [...db.state.kv.values()].filter((r) => r.id.startsWith('result:')).sort((a, b) => b.updated - a.updated).slice(0, 5);
  return `<p class="muted">${QUESTIONS.length} original study questions covering ideas shared by SY0-701 and SY0-801. They are not real exam questions, so use a full practice test as well.</p>
    <div class="grid">
      <button class="btn primary" data-act="p-start" data-k="quick">⚡ Quick 10<br><span class="small">Answers explained as you go</span></button>
      <button class="btn" data-act="p-start" data-k="timed">⏱️ Timed 30<br><span class="small">30 minutes, answers at the end</span></button>
      <button class="btn" data-act="p-drill" data-k="ports">🚪 Port drill<br><span class="small">Learn port numbers</span></button>
      <button class="btn" data-act="p-drill" data-k="subnet">🧮 Subnet drill<br><span class="small">Endless random questions</span></button>
    </div>
    <h2>By domain</h2>
    ${domainStats().map((s) => `<div class="card" style="margin-bottom:10px"><div class="row spread">
        <b>${s.d + 1}. ${esc(s.name)}</b><button class="btn" data-act="p-start" data-k="domain" data-d="${s.d}">Practise</button></div>
      <div class="bar" style="--c:var(--lime)"><i style="width:${100 * s.mastery}%"></i></div>
      <div class="muted small">${s.right} of ${s.total} answered correctly last time · ${s.weight}% of the exam</div></div>`).join('')}
    ${results.length ? `<h2>Recent timed exams</h2><div class="card">${results.map((r) => `<div class="obj"><span>${new Date(r.updated).toLocaleDateString()}</span><b>${Math.round(100 * r.value.right / r.value.total)}% (${r.value.right}/${r.value.total})</b></div>`).join('')}</div>` : ''}`;
}

export function practice(view) {
  host = view;
  clearInterval(tick);
  if (run && !run.done && run.timed) {
    if (Date.now() >= run.end) finish();
    else tick = setInterval(() => {
      const el = document.getElementById('p-clock');
      if (Date.now() >= run.end) { finish(); if (el) practice(host); }
      else if (el) el.textContent = clock();
    }, 1000);
  }
  view.innerHTML = `<h1>🎯 Practice</h1>${run ? runHTML() : drill ? drillHTML() : menuHTML()}`;
}

const redraw = () => { practice(host); scrollTo(0, 0); };

export const practiceActions = {
  'p-start': (el) => { start(el.dataset.k, +el.dataset.d); redraw(); },
  'p-answer': (el) => {
    if (run.timed && Date.now() >= run.end) { finish(); return redraw(); }
    const q = run.list[run.at];
    q.picked = q.options[+el.dataset.i];
    if (!run.timed) record(q);
    practice(host);
  },
  'p-next': () => { if (run.at === run.list.length - 1) finish(); else run.at++; redraw(); },
  'p-prev': () => { run.at--; redraw(); },
  'p-close': () => {
    if (run && !run.done && run.timed && !confirm('Quit this timed exam? It will not be saved.')) return;
    run = drill = null;
    clearInterval(tick);
    redraw();
  },
  'p-drill': (el) => { newDrill(el.dataset.k); redraw(); },
  'p-drill-answer': (el) => {
    drill.picked = drill.options[+el.dataset.i];
    score[drill.kind][1]++;
    if (drill.picked === drill.right) score[drill.kind][0]++;
    db.logActivity();
    practice(host);
  },
};
