import { parseLevel, run } from './interpreter';
import { parsePy } from './python';
import { solve } from './solver';
import type { Card, Command, Dir, LevelDef, PyLine, Tier } from './types';

/*
 * Neue Rätsel, die der Computer selbst baut. Sie kommen, sobald alle festen Rätsel gelöst sind.
 * Jedes Rätsel hat eine feste Nummer (gen-1, gen-2, ...) und sieht bei gleicher Nummer immer gleich aus.
 * Es sind Code-Rätsel wie in Welt 6 und bei den Profis, und mit jeder Nummer werden sie etwas schwerer.
 */

export const GEN_PREFIX = 'gen-';
export const GEN_TIER: Tier = { id: 'neu', name: 'Neue Rätsel', funki: 'für dich gebaut', color: '#8e44ad', levels: [] };

export const isGenerated = (id: string) => id.startsWith(GEN_PREFIX);
/** Nummer eines gebauten Rätsels (gen-7 → 7), sonst 0 */
export const genIndex = (id: string) => (isGenerated(id) ? Number(id.slice(GEN_PREFIX.length)) || 0 : 0);

/** Wie viele gebaute Rätsel schon gelöst sind */
export const generatedSolved = (solved: Iterable<string>) => [...solved].filter(isGenerated).length;

/** Schwierigkeit 0 bis 3, wächst langsam mit der Nummer */
export const genDifficulty = (n: number) => Math.min(3, Math.floor((n - 1) / 5));

/** Kleiner Zufallsgenerator mit festem Startwert (mulberry32) */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(list: readonly T[], rnd: () => number): T => list[Math.floor(rnd() * list.length) % list.length];
const between = (a: number, b: number, rnd: () => number) => a + (Math.floor(rnd() * (b - a + 1)) % (b - a + 1));

type Letter = 'r' | 'l' | 'u' | 'd';
/**
 * Bausteine für eine Schleife: was unter dem for steht (am Ende wird gegraben) und
 * wo Bäume stehen dürfen, damit man drumherum muss (relativ zum Anfang einer Runde).
 */
interface Motif {
  body: Letter[];
  trees?: [number, number][];
  /** ab welcher Schwierigkeit */
  min: number;
}
const MOTIFS: Motif[] = [
  { body: ['r'], min: 0 },
  { body: ['r', 'r'], min: 0 },
  { body: ['r', 'u'], min: 1 },
  { body: ['u', 'r'], min: 1 },
  { body: ['r', 'd'], min: 1 },
  { body: ['r', 'r', 'u'], min: 2 },
  { body: ['u', 'r', 'r', 'd'], trees: [[1, 0]], min: 2 },
  { body: ['d', 'r', 'r', 'u'], trees: [[1, 0]], min: 2 },
  { body: ['r', 'd', 'r', 'u'], min: 3 },
];

const ROT: Record<Letter, Letter>[] = [
  { r: 'r', l: 'l', u: 'u', d: 'd' },
  { r: 'd', l: 'u', u: 'r', d: 'l' },
  { r: 'l', l: 'r', u: 'd', d: 'u' },
  { r: 'u', l: 'd', u: 'l', d: 'r' },
];
const MIRROR: Record<Letter, Letter> = { r: 'r', l: 'l', u: 'd', d: 'u' };
const STEP: Record<Letter, [number, number]> = { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] };
const DIR: Record<Letter, Dir> = { r: 'right', l: 'left', u: 'up', d: 'down' };

const rotOffset = ([x, y]: [number, number], rot: number, mirror: boolean): [number, number] => {
  let p: [number, number] = [x, mirror ? -y : y];
  for (let k = 0; k < rot; k++) p = [-p[1], p[0]];
  return p;
};

interface Seg {
  kind: 'loop' | 'line';
  repeat: number;
  body: Letter[];
  dig: boolean;
  trees: [number, number][];
}

const MAX_W = 10;
const MAX_H = 5;

/** Baut den Plan (Schleifen und einzelne Zeilen) für eine Schwierigkeit */
function plan(d: number, rnd: () => number): Seg[] {
  const loops = d === 0 ? 1 : d === 1 ? between(1, 2, rnd) : d === 2 ? 2 : between(2, 3, rnd);
  const motifs = MOTIFS.filter((m) => m.min <= d);
  const segs: Seg[] = [];
  let rot = between(0, 1, rnd); // erst nach rechts oder nach unten
  for (let k = 0; k < loops; k++) {
    if (k > 0) {
      // Zwischen zwei Schleifen: ein Schritt um die Ecke, manchmal mit Graben
      rot = (rot + pick([1, 3], rnd)) % 4;
      const turn = ROT[rot].r;
      segs.push({ kind: 'line', repeat: 1, body: [turn], dig: rnd() < 0.5, trees: [] });
    } else if (rnd() < 0.4) {
      segs.push({ kind: 'line', repeat: 1, body: [ROT[rot].r], dig: false, trees: [] });
    }
    const m = pick(motifs, rnd);
    const mirror = rnd() < 0.5;
    const body = m.body.map((c) => ROT[rot][mirror ? MIRROR[c] : c]);
    const len = body.length;
    const repeat = len >= 3 ? between(2, 3, rnd) : between(3, d >= 2 ? 6 : 5, rnd);
    segs.push({ kind: 'loop', repeat, body, dig: true, trees: (m.trees ?? []).map((t) => rotOffset(t, rot, mirror)) });
  }
  if (rnd() < 0.35) segs.push({ kind: 'line', repeat: 1, body: [ROT[rot].r], dig: true, trees: [] });
  return segs;
}

/** Läuft den Plan ab: Weg, Knochen und Bäume. null, wenn er nicht passt. */
function walk(segs: Seg[]) {
  let x = 0;
  let y = 0;
  const visited = new Set<string>(['0,0']);
  const bones: [number, number][] = [];
  const trees: [number, number][] = [];
  const key = (a: number, b: number) => `${a},${b}`;
  for (const s of segs) {
    for (let r = 0; r < s.repeat; r++) {
      const sx = x;
      const sy = y;
      for (const c of s.body) {
        x += STEP[c][0];
        y += STEP[c][1];
        visited.add(key(x, y));
      }
      if (s.dig) {
        if (bones.some(([bx, by]) => bx === x && by === y)) return null;
        bones.push([x, y]);
      }
      for (const [tx, ty] of s.trees) trees.push([sx + tx, sy + ty]);
    }
  }
  const all = [[0, 0], ...bones, ...[...visited].map((k) => k.split(',').map(Number))];
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const box = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  if (box.x1 - box.x0 + 1 > MAX_W || box.y1 - box.y0 + 1 > MAX_H) return null;
  if (bones.length < 3) return null;
  return { visited, bones, trees: trees.filter(([a, b]) => !visited.has(key(a, b))), box };
}

function toLines(segs: Seg[]): PyLine[] {
  const out: PyLine[] = [];
  for (const s of segs) {
    const cmds: Command[] = [...s.body.map((c) => DIR[c]), ...(s.dig ? (['light'] as const) : [])];
    if (s.kind === 'loop') {
      out.push({ cmd: 'for', indent: 0, repeat: s.repeat });
      out.push(...cmds.map((cmd) => ({ cmd, indent: 1 })));
    } else {
      out.push(...cmds.map((cmd) => ({ cmd, indent: 0 })));
    }
  }
  return out;
}

/** Baut einen oder zwei Fehler in den Code (für Fehler-such-Rätsel) */
function addBugs(lines: PyLine[], count: number, rnd: () => number): PyLine[] {
  const out = structuredClone(lines);
  const done = new Set<number>();
  for (let tries = 0; done.size < count && tries < 30; tries++) {
    const kind = pick(['number', 'indent', 'dir'] as const, rnd);
    if (kind === 'number') {
      const n = out.findIndex((l, k) => l.cmd === 'for' && !done.has(k) && rnd() < 0.7);
      if (n < 0) continue;
      const r = out[n].repeat!;
      out[n] = { ...out[n], repeat: r <= 2 ? r + 1 : r - 1 };
      done.add(n);
    } else if (kind === 'indent') {
      // letzte Zeile einer Schleife nicht eingerückt
      const n = out.findIndex((l, k) => l.indent === 1 && out[k - 1]?.indent === 1 && out[k + 1]?.indent !== 1 && !done.has(k));
      if (n < 0) continue;
      out[n] = { ...out[n], indent: 0 };
      done.add(n);
    } else {
      const moves = out.map((l, k) => k).filter((k) => ['up', 'down', 'left', 'right'].includes(out[k].cmd) && !done.has(k));
      if (!moves.length) continue;
      const n = pick(moves, rnd);
      const swap: Record<string, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };
      out[n] = { ...out[n], cmd: swap[out[n].cmd] };
      done.add(n);
    }
  }
  return out;
}

const INTROS = [
  'Ein ganz neues Rätsel, nur für dich gebaut! Hier liegen {n} Knochen. Schreib den Code mit for, sonst reichen die Zeilen nicht.',
  'Schau dir den Weg genau an: Was wiederholt sich? Das kommt unter das for. {n} Knochen warten auf mich!',
  'Neues Rätsel! {n} Knochen sind vergraben. Zähl genau, wie oft sich etwas wiederholt.',
  'Hui, {n} Knochen! Wie kurz bekommst du den Code? Denk an das Einrücken.',
  'Das hat noch niemand gespielt! Finde die Muster im Weg und grab alle {n} Knochen aus.',
];
const BUG_INTROS = [
  'Ich habe selbst Code geschrieben, aber er klappt nicht! Drück auf Start und finde den Fehler. Es sind {b}.',
  'Oh nein, in meinem Code steckt {b}! Schau dir die Zahlen, Pfeile und das Einrücken genau an.',
];

/** Baut Rätsel Nummer n (ab 1). Gleiche Nummer, gleiches Rätsel. */
export function generateLevel(n: number): LevelDef {
  const d = genDifficulty(n);
  for (let attempt = 0; attempt < 400; attempt++) {
    const rnd = rng(n * 7919 + attempt * 104729 + 17);
    const segs = plan(attempt > 200 ? Math.max(0, d - 1) : d, rnd);
    const w = walk(segs);
    if (!w) continue;
    const { box, bones, trees, visited } = w;
    const width = box.x1 - box.x0 + 1;
    const height = box.y1 - box.y0 + 1;
    const grid = Array.from({ length: height }, () => Array.from({ length: width }, () => '.'));
    const at = (x: number, y: number) => [x - box.x0, y - box.y0] as const;
    for (const [tx, ty] of trees) {
      const [gx, gy] = at(tx, ty);
      if (gy >= 0 && gy < height && gx >= 0 && gx < width) grid[gy][gx] = 'T';
    }
    // Deko und ein paar Hindernisse neben dem Weg
    for (let gy = 0; gy < height; gy++) {
      for (let gx = 0; gx < width; gx++) {
        if (grid[gy][gx] !== '.' || visited.has(`${gx + box.x0},${gy + box.y0}`)) continue;
        const r = rnd();
        if (r < 0.06 + d * 0.04) grid[gy][gx] = pick(['T', 'R'], rnd);
        else if (r < 0.22) grid[gy][gx] = 'F';
      }
    }
    for (const [bx, by] of bones) {
      const [gx, gy] = at(bx, by);
      grid[gy][gx] = 'L';
    }
    const [sx, sy] = at(0, 0);
    grid[sy][sx] = 'S';

    const solutionCode = toLines(segs);
    const used = new Set<Card>(solutionCode.map((l) => (l.cmd === 'for' ? 'loop' : l.cmd)));
    if (d >= 2) used.add(pick(['up', 'down', 'left', 'right'] as const, rnd));
    const palette = (['up', 'down', 'left', 'right', 'light', 'loop'] as Card[]).filter((c) => used.has(c));
    const slots = solutionCode.length + (d === 0 ? 1 : 0);
    const id = `${GEN_PREFIX}${n}`;
    const def: LevelDef = { id, map: grid.map((r) => r.join('')), mode: 'code', palette, slots, solutionCode, intro: '' };

    const lvl = parseLevel(def);
    const sol = parsePy(solutionCode);
    if (sol.error || run(lvl, sol.program).outcome !== 'success') continue;
    // Ohne Schleife darf es nicht in die Zeilen passen
    const plain = solve(lvl, slots);
    if (plain) continue;

    const bugs = d >= 1 && rnd() < 0.3 ? (d >= 3 && rnd() < 0.5 ? 2 : 1) : 0;
    if (bugs) {
      const pre = addBugs(solutionCode, bugs, rnd);
      const diff = pre.filter((l, k) => JSON.stringify(l) !== JSON.stringify(solutionCode[k])).length;
      const p = parsePy(pre);
      if (diff === bugs && (p.error || run(lvl, p.program).outcome !== 'success')) {
        def.prefilledCode = pre;
        def.intro = pick(BUG_INTROS, rnd).replace('{b}', bugs === 1 ? 'ein Fehler' : 'zwei Fehler').replace('Es sind ein Fehler', 'Es ist ein Fehler');
        return def;
      }
    }
    def.intro = pick(INTROS, rnd).replace('{n}', String(bones.length));
    return def;
  }
  throw new Error(`Rätsel ${n} ließ sich nicht bauen`);
}
