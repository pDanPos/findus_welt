import { pushOut } from './collision';
import { cleanPuzzles, type CustomPuzzle } from '../engine/custom';
import { isElement, isSolid, type ElementId } from './elements';

export interface Pos {
  x: number;
  y: number;
}

/** Eine selbst gebaute Welt. `rows[y][x]` ist ein Baustein-Zeichen (siehe elements.ts) */
export interface WorldMap {
  id: string;
  name: string;
  rows: string[];
  /** Drehung pro Feld in Vierteldrehungen im Uhrzeigersinn ('0' bis '3'), gleiche Form wie rows. Fehlt = 0 */
  turns?: string[];
  /** Knochen, die Findus nach gelösten Rätseln vergraben hat (Feld-Koordinaten) */
  bones?: [number, number][];
  /** Selbst gebaute Rätsel, die in dieser Welt als „?“ auftauchen */
  puzzles?: CustomPuzzle[];
  /** Wo Findus beim Losspazieren steht */
  start: Pos;
  created: number;
  updated: number;
}

export const SIZES = {
  klein: { w: 12, h: 9 },
  mittel: { w: 16, h: 12 },
  gross: { w: 24, h: 16 },
} as const;
export type SizeName = keyof typeof SIZES;

export const width = (w: WorldMap) => w.rows[0]?.length ?? 0;
export const height = (w: WorldMap) => w.rows.length;

export function cell(w: WorldMap, x: number, y: number): string {
  if (y < 0 || y >= w.rows.length || x < 0 || x >= w.rows[y].length) return '#';
  return w.rows[y][x];
}

/** Rand und feste Bausteine blockieren */
export const blocked = (w: WorldMap, x: number, y: number) => isSolid(cell(w, x, y));

const uid = () => Math.random().toString(36).slice(2, 10);

export function createWorld(name: string, size: SizeName = 'mittel'): WorldMap {
  const { w, h } = SIZES[size];
  const now = Date.now();
  return {
    id: uid(),
    name,
    rows: Array.from({ length: h }, () => '.'.repeat(w)),
    turns: Array.from({ length: h }, () => '0'.repeat(w)),
    start: { x: Math.floor(w / 2), y: Math.floor(h / 2) },
    created: now,
    updated: now,
  };
}

/**
 * Setzt einen Baustein. Auf Findus' Startfeld darf nichts Festes stehen;
 * dann bleibt die Welt unverändert und die Funktion gibt false zurück.
 */
export function place(w: WorldMap, x: number, y: number, id: ElementId, turn = 0): boolean {
  if (cell(w, x, y) === '#' || (cell(w, x, y) === id && turnAt(w, x, y) === turn)) return false;
  if (isSolid(id) && w.start.x === x && w.start.y === y) return false;
  const row = w.rows[y];
  w.rows = w.rows.map((r, k) => (k === y ? row.slice(0, x) + id + row.slice(x + 1) : r));
  setTurn(w, x, y, turn);
  w.updated = Date.now();
  return true;
}

/** Drehung eines Feldes (0 bis 3 Vierteldrehungen im Uhrzeigersinn, von oben gesehen) */
export function turnAt(w: WorldMap, x: number, y: number): number {
  const c = w.turns?.[y]?.[x];
  return c ? Number(c) % 4 : 0;
}

function setTurn(w: WorldMap, x: number, y: number, turn: number) {
  const rows = w.turns && w.turns.length === w.rows.length ? w.turns : w.rows.map((r) => '0'.repeat(r.length));
  const row = rows[y].padEnd(w.rows[y].length, '0');
  w.turns = rows.map((r, k) => (k === y ? row.slice(0, x) + String(((turn % 4) + 4) % 4) + row.slice(x + 1) : r));
}

/** Gegenstand auf einem Feld um eine Vierteldrehung weiterdrehen; false bei leerer Wiese */
export function rotate(w: WorldMap, x: number, y: number): boolean {
  const c = cell(w, x, y);
  if (c === '#' || c === '.') return false;
  setTurn(w, x, y, turnAt(w, x, y) + 1);
  w.updated = Date.now();
  return true;
}

/** Findus' Startfeld verschieben (nur auf begehbare Felder) */
export function moveStart(w: WorldMap, x: number, y: number): boolean {
  if (blocked(w, x, y)) return false;
  w.start = { x, y };
  w.updated = Date.now();
  return true;
}

/** Felder, die Findus vom Start aus erreichen kann */
export function reachable(w: WorldMap, from: Pos = w.start, wall: (c: string) => boolean = () => false): Set<string> {
  const seen = new Set<string>();
  if (blocked(w, from.x, from.y)) return seen;
  const queue: Pos[] = [from];
  seen.add(`${from.x},${from.y}`);
  while (queue.length) {
    const p = queue.shift()!;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const q = { x: p.x + dx, y: p.y + dy };
      const k = `${q.x},${q.y}`;
      if (seen.has(k) || blocked(w, q.x, q.y) || wall(cell(w, q.x, q.y))) continue;
      seen.add(k);
      queue.push(q);
    }
  }
  return seen;
}

/**
 * Sucht ein Feld für ein neues „?“: erreichbar, nicht zu nah und nicht zu weit von Findus,
 * und nicht neben einem anderen „?“. Gibt null zurück, wenn es keins gibt.
 */
export function pickSpawn(w: WorldMap, player: Pos, taken: Pos[], rnd: () => number = Math.random, facing?: number): Pos | null {
  const reach = reachable(w, { x: Math.floor(player.x), y: Math.floor(player.y) });
  const all = [...reach].map((k) => {
    const [x, y] = k.split(',').map(Number);
    return { x, y };
  });
  const dist = (a: Pos, b: Pos) => Math.hypot(a.x + 0.5 - b.x, a.y + 0.5 - b.y);
  const farFromOthers = (p: Pos) => taken.every((t) => Math.abs(t.x - p.x) + Math.abs(t.y - p.y) >= 3);
  // Blickrichtung (Bogenmaß, 0 = nach unten auf der Karte): erst vor Findus suchen, dann überall
  const ahead = (p: Pos) => facing === undefined || (Math.sin(facing) * (p.x + 0.5 - player.x) + Math.cos(facing) * (p.y + 0.5 - player.y)) / dist(p, player) > 0.4;
  for (const [min, max, front] of [
    [2.5, 7, true],
    [2.5, 7, false],
    [1.5, 12, false],
    [1.2, Infinity, false],
  ] as const) {
    const options = all.filter((p) => {
      const d = dist(p, player);
      return d >= min && d <= max && farFromOthers(p) && (!front || ahead(p));
    });
    if (options.length) return options[Math.floor(rnd() * options.length) % options.length];
  }
  return null;
}

/**
 * Bewegt einen Kreis (Findus, Radius r in Feldern) und lässt ihn an Gegenständen entlanggleiten.
 * Jeder Baustein hat seine eigene Form (siehe collision.ts), nicht das ganze Feld.
 * Positionen in Feld-Einheiten, (0,0) ist die obere linke Ecke der Karte.
 */
export function slide(w: WorldMap, from: Pos, to: Pos, r: number): Pos {
  const at = (x: number, y: number) => cell(w, x, y);
  const turn = (x: number, y: number) => turnAt(w, x, y);
  // In kleinen Schritten, damit Findus auch bei Ruckeln nicht durch dünne Zäune rutscht
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (r * 0.5)));
  let p = { ...from };
  const dx = (to.x - from.x) / steps;
  const dy = (to.y - from.y) / steps;
  for (let k = 0; k < steps; k++) {
    const out = pushOut(at, p.x + dx, p.y + dy, r, turn);
    if (out.stuck) break;
    p = { x: out.x, y: out.y };
  }
  return p;
}

/** So viele Knochen bleiben in einer Welt liegen (die ältesten verschwinden) */
export const MAX_BONES = 120;

/** Findus vergräbt einen Knochen an dieser Stelle */
export function buryBone(w: WorldMap, at: Pos) {
  w.bones = [...(w.bones ?? []), [Math.round(at.x * 100) / 100, Math.round(at.y * 100) / 100] as [number, number]].slice(-MAX_BONES);
}

/** Prüft gespeicherte Daten und repariert, was nicht passt */
export function sanitize(raw: unknown): WorldMap | null {
  const w = raw as WorldMap;
  if (!w || typeof w.id !== 'string' || !Array.isArray(w.rows) || w.rows.length === 0) return null;
  const width = Math.max(...w.rows.map((r) => (typeof r === 'string' ? r.length : 0)));
  if (width === 0) return null;
  const rows = w.rows.map((r) =>
    Array.from({ length: width }, (_, x) => {
      const c = typeof r === 'string' ? r[x] : undefined;
      return c && isElement(c) ? c : '.';
    }).join(''),
  );
  const out: WorldMap = {
    id: w.id,
    name: typeof w.name === 'string' && w.name ? w.name : 'Meine Welt',
    rows,
    turns: rows.map((r, y) => Array.from({ length: r.length }, (_, x) => (/[0-3]/.test(w.turns?.[y]?.[x] ?? '') ? w.turns![y][x] : '0')).join('')),
    start: { x: Number(w.start?.x) || 0, y: Number(w.start?.y) || 0 },
    bones: (Array.isArray(w.bones) ? w.bones : [])
      .filter((b) => Array.isArray(b) && Number.isFinite(b[0]) && Number.isFinite(b[1]))
      .slice(-MAX_BONES)
      .map((b) => [Number(b[0]), Number(b[1])] as [number, number]),
    puzzles: cleanPuzzles(w.puzzles),
    created: Number(w.created) || Date.now(),
    updated: Number(w.updated) || Date.now(),
  };
  if (blocked(out, out.start.x, out.start.y)) {
    const free = rows.flatMap((r, y) => [...r].map((c, x) => ({ x, y, c }))).find((p) => !isSolid(p.c));
    if (!free) return null;
    out.start = { x: free.x, y: free.y };
  }
  return out;
}

/** Eine fertige Beispielwelt, damit man sofort losspazieren kann */
export function sampleWorld(): WorldMap {
  const rows = [
    'PPPPTPPPIPPPPPPP',
    'P..F.O.D..Q.F.GP',
    'T.HM.MHD.T..B..P',
    'P.FDDDDD..F..f.T',
    'P..D.F.D..WXW..P',
    'T..D.S.DDDUUUDRP',
    'P.LDN..D..WWX..P',
    'PF.D...DF.J...FT',
    'P.ZZZ.ADDDZZYZZP',
    'P.ZCEVVD..ZOJOZP',
    'PFK....D.FZZZZZP',
    'PPTPPPPPPPPIPPPP',
  ];
  const now = Date.now();
  return { id: 'beispiel', name: 'Findus’ Dorf', rows, start: { x: 7, y: 7 }, created: now, updated: now };
}
