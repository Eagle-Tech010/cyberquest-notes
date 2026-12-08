// Offline study tools. Pure functions, so they can be tested on their own.
const bytes = (s) => new TextEncoder().encode(s);
const text = (b) => new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(b));

export const CODECS = {
  'Base64': [(s) => btoa(String.fromCharCode(...bytes(s))), (s) => text([...atob(s.trim())].map((c) => c.charCodeAt(0)))],
  'Hex': [(s) => [...bytes(s)].map((b) => b.toString(16).padStart(2, '0')).join(' '),
    (s) => { const h = s.replace(/0x|[\s:]/g, ''); if (!/^([0-9a-f]{2})*$/i.test(h)) throw new Error('Not valid hex'); return text((h.match(/../g) || []).map((x) => parseInt(x, 16))); }],
  'Binary': [(s) => [...bytes(s)].map((b) => b.toString(2).padStart(8, '0')).join(' '),
    (s) => { const h = s.replace(/\s/g, ''); if (!/^([01]{8})*$/.test(h)) throw new Error('Needs groups of 8 bits'); return text((h.match(/.{8}/g) || []).map((x) => parseInt(x, 2))); }],
  'URL': [encodeURIComponent, decodeURIComponent],
  'ROT13': [rot13, rot13],
};

function rot13(s) {
  return s.replace(/[a-z]/gi, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode((c.charCodeAt(0) - base + 13) % 26 + base);
  });
}

export function subnet(input) {
  const m = input.trim().match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)\s*\/\s*(\d+)$/);
  if (!m || m.slice(1, 5).some((n) => +n > 255) || +m[5] > 32) throw new Error('Use a form like 192.168.1.10/24');
  const ip = ((+m[1] << 24) | (+m[2] << 16) | (+m[3] << 8) | +m[4]) >>> 0;
  const bits = +m[5];
  const mask = bits ? (0xffffffff << (32 - bits)) >>> 0 : 0;
  const net = (ip & mask) >>> 0;
  const bc = (net | ~mask) >>> 0;
  const fmt = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
  const size = 2 ** (32 - bits);
  return [
    ['Subnet mask', fmt(mask)], ['Network', fmt(net)], ['Broadcast', fmt(bc)],
    ['First host', fmt(bits >= 31 ? net : net + 1)], ['Last host', fmt(bits >= 31 ? bc : bc - 1)],
    ['Usable hosts', String(bits >= 31 ? size : size - 2)],
  ];
}

export function chmod(octal) {
  if (!/^[0-7]{3}$/.test(octal)) throw new Error('Enter three digits from 0 to 7, e.g. 755');
  const sym = [...octal].map((d) => ['r', 'w', 'x'].map((c, i) => (+d & (4 >> i) ? c : '-')).join(''));
  return [['Symbolic', sym.join('')], ['Owner', sym[0]], ['Group', sym[1]], ['Others', sym[2]]];
}

export async function hashes(s) {
  if (!crypto.subtle) throw new Error('Hashing needs https or localhost');
  const out = [];
  for (const alg of ['SHA-1', 'SHA-256', 'SHA-512']) {
    const buf = await crypto.subtle.digest(alg, bytes(s));
    out.push([alg, [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')]);
  }
  return out;
}

// Spaced repetition: grade 0 = again, 1 = good, 2 = easy.
export function schedule(card, grade) {
  let { interval = 0, ease = 2.5 } = card;
  if (grade === 0) { interval = 0; ease = Math.max(1.3, ease - 0.2); }
  else {
    if (grade === 2) ease += 0.15;
    interval = interval === 0 ? (grade === 2 ? 3 : 1) : Math.round(interval * ease * (grade === 2 ? 1.3 : 1));
  }
  return { interval: Math.min(interval, 365), ease };
}
