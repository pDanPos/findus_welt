import { sanitize, type WorldMap } from './world';

/**
 * Welten teilen: eine Welt wird zu einem kurzen Text (für Link und QR-Code) und wieder zurück.
 * Lange Reihen gleicher Felder werden zusammengefasst („*P0f“ = 15 Tannen), damit der Code klein bleibt.
 */
const SEP = '|';

export function packRuns(s: string): string {
  let out = '';
  for (let i = 0; i < s.length; ) {
    let j = i;
    while (j < s.length && s[j] === s[i] && j - i < 1295) j++;
    const n = j - i;
    out += n >= 4 ? `*${s[i]}${n.toString(36).padStart(2, '0')}` : s[i].repeat(n);
    i = j;
  }
  return out;
}

export function unpackRuns(s: string): string {
  let out = '';
  for (let i = 0; i < s.length; ) {
    if (s[i] === '*') {
      out += s[i + 1].repeat(parseInt(s.slice(i + 2, i + 4), 36) || 0);
      i += 4;
    } else out += s[i++];
  }
  return out;
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code: string): string {
  const b = code.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b + '='.repeat((4 - (b.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** Welt zu Code */
export function encodeWorld(w: WorldMap): string {
  const width = w.rows[0].length;
  const turns = (w.turns ?? []).join('');
  const parts = [
    'v1',
    encodeURIComponent(w.name),
    String(width),
    packRuns(w.rows.join('')),
    /[1-3]/.test(turns) ? packRuns(turns) : '',
    `${w.start.x},${w.start.y}`,
    (w.puzzles ?? []).map((p) => `${p.map[0].length}:${packRuns(p.map.join(''))}`).join(','),
  ];
  return toBase64Url(parts.join(SEP));
}

/** Code (oder ganzer Link) zu Welt; null, wenn er nicht passt */
export function decodeWorld(input: string): WorldMap | null {
  try {
    const m = input.trim().match(/(?:[#&?]w=)?([A-Za-z0-9_-]+)$/);
    if (!m) return null;
    const [v, name, width, rows, turns, start, puzzles] = fromBase64Url(m[1]).split(SEP);
    if (v !== 'v1') return null;
    const wd = Number(width);
    const all = unpackRuns(rows);
    if (!wd || all.length % wd) return null;
    const split = (s: string, n: number) => Array.from({ length: s.length / n }, (_, k) => s.slice(k * n, k * n + n));
    const [sx, sy] = start.split(',').map(Number);
    const now = Date.now();
    return sanitize({
      id: `geteilt-${now.toString(36)}`,
      name: decodeURIComponent(name) || 'Geteilte Welt',
      rows: split(all, wd),
      turns: turns ? split(unpackRuns(turns), wd) : undefined,
      start: { x: sx, y: sy },
      puzzles: (puzzles ? puzzles.split(',') : []).map((p, k) => {
        const [pw, map] = p.split(':');
        return { id: `p${k}-${now.toString(36)}`, map: split(unpackRuns(map), Number(pw) || 1) };
      }),
      created: now,
      updated: now,
    });
  } catch {
    return null;
  }
}

/** Link zum Teilen (öffnet die App und bietet die Welt zum Speichern an) */
export function shareLink(w: WorldMap, base = `${location.origin}${location.pathname}`): string {
  return `${base}#w=${encodeWorld(w)}`;
}
