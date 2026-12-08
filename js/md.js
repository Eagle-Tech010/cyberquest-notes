// Small Markdown renderer. All text is HTML-escaped before any markup is added,
// so XSS payloads you paste into your notes are shown as text and never run.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const KEYWORDS = new Set(('and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield match case ' +
  'function const let var new this echo then fi do done sudo SELECT FROM WHERE UNION INSERT UPDATE DELETE').split(' '));

export function highlight(code, lang = '') {
  const hashComments = !/^(js|javascript|html|c|json)$/i.test(lang);
  const re = new RegExp(
    `(${hashComments ? '#.*' : '\\/\\/.*'})|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*')|(\\b\\d+(?:\\.\\d+)*\\b)|([A-Za-z_]\\w*)(?=(\\()?)`, 'g');
  let out = '', last = 0, m;
  while ((m = re.exec(code))) {
    const [all, com, str, num, word, call] = m;
    out += esc(code.slice(last, m.index));
    const cls = com ? 'c' : str ? 's' : num ? 'n' : KEYWORDS.has(word) ? 'k' : call ? 'f' : '';
    out += cls ? `<span class="tk-${cls}">${esc(all)}</span>` : esc(all);
    last = m.index + all.length;
  }
  return out + esc(code.slice(last));
}

const CALLOUTS = {
  TIP: ['var(--lime)', '💡 Tip'], NOTE: ['var(--cyan)', '📘 Note'], WARNING: ['var(--amber)', '⚠️ Warning'],
  EXAM: ['var(--pink)', '🎯 Exam tip'], FLAG: ['var(--violet)', '🚩 Flag'],
};

function inline(text, images) {
  const kept = [];
  const keep = (html) => `\u0000${kept.push(html) - 1}\u0000`;
  let s = text.replace(/\u0000/g, '')
    .replace(/`([^`]+)`/g, (_, c) => keep(`<code>${esc(c)}</code>`))
    .replace(/!\[([^\]]*)\]\(img:([\w-]+)\)/g, (_, alt, id) => {
      const data = images.get(id)?.data;
      return keep(/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(data || '')
        ? `<img src="${data}" alt="${esc(alt)}">` : `<em>[missing image]</em>`);
    })
    .replace(/\[\[([^\[\]\n]+)\]\]/g, (_, title) => keep(`<a href="#link/${encodeURIComponent(title.trim().toWellFormed?.() ?? title.trim())}">🔗 ${esc(title)}</a>`))
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|#[\w/-]*)\)/g, (_, label, url) =>
      keep(`<a href="${esc(url)}"${url[0] === '#' ? '' : ' target="_blank" rel="noopener noreferrer"'}>${esc(label)}</a>`));
  s = esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\s][^*]*)\*/g, '<em>$1</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/==([^=]+)==/g, '<mark>$1</mark>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[i]);
}

export function render(src, images = new Map()) {
  const lines = String(src || '').replace(/\r/g, '').split('\n');
  const inl = (t) => inline(t, images);
  let html = '', i = 0;
  const isBlock = (l) => /^(```|#{1,4} |>|\s*([-*]|\d+\.) |\||---+\s*$)/.test(l);
  const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  while (i < lines.length) {
    const line = lines[i];
    let m;
    if ((m = line.match(/^```\s*([\w+-]*)/))) {
      const body = [];
      for (i++; i < lines.length && !/^```/.test(lines[i]); i++) body.push(lines[i]);
      i++;
      html += `<pre><button class="copy" data-act="copy">Copy</button><code>${highlight(body.join('\n'), m[1])}</code></pre>`;
    } else if ((m = line.match(/^(#{1,4}) (.*)/))) {
      html += `<h${m[1].length}>${inl(m[2])}</h${m[1].length}>`; i++;
    } else if (/^---+\s*$/.test(line)) {
      html += '<hr>'; i++;
    } else if (line.startsWith('>')) {
      const body = [];
      for (; i < lines.length && lines[i].startsWith('>'); i++) body.push(lines[i].replace(/^> ?/, ''));
      const tag = body[0]?.match(/^\[!(\w+)\]\s*(.*)/);
      const kind = tag && CALLOUTS[tag[1].toUpperCase()];
      if (kind) {
        body[0] = tag[2];
        html += `<div class="callout" style="--c:${kind[0]}"><strong class="ct">${kind[1]}</strong>${body.filter(Boolean).map(inl).join('<br>')}</div>`;
      } else html += `<blockquote><p>${body.map(inl).join('<br>')}</p></blockquote>`;
    } else if (line.startsWith('|') && /^\|?[\s:|-]+\|?$/.test(lines[i + 1] || '')) {
      const head = cells(line);
      let rows = '';
      for (i += 2; i < lines.length && lines[i].startsWith('|'); i++) rows += `<tr>${cells(lines[i]).map((c) => `<td>${inl(c)}</td>`).join('')}</tr>`;
      html += `<table><tr>${head.map((c) => `<th>${inl(c)}</th>`).join('')}</tr>${rows}</table>`;
    } else if (/^\s*([-*]|\d+\.) /.test(line)) {
      const tag = /^\s*\d+\./.test(line) ? 'ol' : 'ul';
      let items = '';
      for (; i < lines.length && (m = lines[i].match(/^(\s*)([-*]|\d+\.) (.*)/)); i++) {
        const indent = m[1].length ? ` style="margin-left:${Math.min(m[1].length, 8) * 8}px"` : '';
        const task = m[3].match(/^\[( |x|X)\] (.*)/);
        items += task
          ? `<li class="task"${indent}><input type="checkbox" data-line="${i}"${task[1] === ' ' ? '' : ' checked'}>${inl(task[2])}</li>`
          : `<li${indent}>${inl(m[3])}</li>`;
      }
      html += `<${tag}>${items}</${tag}>`;
    } else if (!line.trim()) {
      i++;
    } else {
      const body = [line];
      for (i++; i < lines.length && lines[i].trim() && !isBlock(lines[i]); i++) body.push(lines[i]);
      html += `<p>${body.map(inl).join('<br>')}</p>`;
    }
  }
  return html;
}
