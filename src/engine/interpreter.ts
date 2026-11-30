import { isLoop, type Block, type Command, type Dir, type LevelDef, type ParsedLevel, type Pos, type Ref, type Step } from './types';

export const DELTA: Record<Dir, Pos> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const BLOCKING = new Set(['T', 'R']);

/** `lenient`: für die Rätsel-Werkstatt, wo Findus oder Knochen noch fehlen dürfen */
export function parseLevel(def: LevelDef, lenient = false): ParsedLevel {
  const tiles = def.map.map((row) => row.split(''));
  const height = tiles.length;
  const width = tiles[0]?.length ?? 0;
  let start: Pos | null = null;
  const lanterns: Pos[] = [];
  tiles.forEach((row, y) => {
    if (row.length !== width) throw new Error(`Level ${def.id}: Zeile ${y} hat falsche Länge`);
    row.forEach((t, x) => {
      if (t === 'S') start = { x, y };
      if (t === 'L') lanterns.push({ x, y });
    });
  });
  if (lenient) return { def, width, height, start: start ?? { x: -9, y: -9 }, lanterns, tiles };
  if (!start) throw new Error(`Level ${def.id}: kein Startfeld`);
  if (lanterns.length === 0) throw new Error(`Level ${def.id}: keine Laterne`);
  return { def, width, height, start, lanterns, tiles };
}

export function isBlocked(lvl: ParsedLevel, p: Pos): boolean {
  if (p.x < 0 || p.y < 0 || p.x >= lvl.width || p.y >= lvl.height) return true;
  return BLOCKING.has(lvl.tiles[p.y][p.x]);
}

export function lanternAt(lvl: ParsedLevel, p: Pos): number {
  return lvl.lanterns.findIndex((l) => l.x === p.x && l.y === p.y);
}

/** Wie viele Karten der Plan belegt (Wiederhole-Karte zählt mit ihrem Inhalt) */
export function slotsUsed(program: Block[]): number {
  return program.reduce((n, b) => n + (isLoop(b) ? 1 + b.body.length : 1), 0);
}

/** Plan in einzelne Schritte auflösen, jeweils mit Adresse des Planteils */
export function flatten(program: Block[], magic: Command[] = []): { cmd: Command; ref: Ref; round?: number }[] {
  const out: { cmd: Command; ref: Ref; round?: number }[] = [];
  const emit = (s: Step, ref: Ref, round?: number) => {
    if (s === 'magic') magic.forEach((cmd, m) => out.push({ cmd, ref: { ...ref, m }, round }));
    else out.push({ cmd: s, ref, round });
  };
  program.forEach((b, i) => {
    if (isLoop(b)) {
      for (let r = 0; r < b.repeat; r++) b.body.forEach((s, j) => emit(s, { i, j }, r));
    } else {
      emit(b, { i });
    }
  });
  return out;
}

export type StepEvent =
  | { kind: 'move'; ref: Ref; round?: number; to: Pos }
  | { kind: 'bump'; ref: Ref; round?: number; at: Pos; toward: Pos }
  | { kind: 'light'; ref: Ref; round?: number; at: Pos; lantern: number }
  | { kind: 'fizzle'; ref: Ref; round?: number; at: Pos }
  | { kind: 'turn'; ref: Ref; round?: number; at: Pos; dir: Dir };

export type Outcome = 'success' | 'bump' | 'unfinished' | 'loop';

export interface RunResult {
  events: StepEvent[];
  outcome: Outcome;
  /** Planteil, bei dem es schiefging */
  errorRef?: Ref;
  pos: Pos;
  lit: Set<number>;
}

/**
 * Führt der Plan Schritt für Schritt aus und beschreibt, was passiert.
 * `magic` ist der Inhalt der Zauberkiste. Mit `from` lässt sich an einer anderen Stelle
 * weitermachen (Welt 0: jede Karte wirkt sofort).
 */
export function run(
  lvl: ParsedLevel,
  program: Block[],
  opts: { magic?: Command[]; from?: { pos: Pos; lit: Iterable<number> } } = {},
): RunResult {
  const { magic = [], from } = opts;
  let pos = { ...(from?.pos ?? lvl.start) };
  const lit = new Set<number>(from?.lit ?? []);
  const events: StepEvent[] = [];

  for (const { cmd, ref, round } of flatten(program, magic)) {
    if (cmd === 'light') {
      const l = lanternAt(lvl, pos);
      if (l >= 0) {
        lit.add(l);
        events.push({ kind: 'light', ref, round, at: pos, lantern: l });
      } else {
        events.push({ kind: 'fizzle', ref, round, at: pos });
      }
      continue;
    }
    const d = DELTA[cmd];
    const next = { x: pos.x + d.x, y: pos.y + d.y };
    if (isBlocked(lvl, next)) {
      events.push({ kind: 'bump', ref, round, at: pos, toward: next });
      return { events, outcome: 'bump', errorRef: ref, pos, lit };
    }
    pos = next;
    events.push({ kind: 'move', ref, round, to: pos });
  }

  const outcome = lit.size === lvl.lanterns.length ? 'success' : 'unfinished';
  return { events, outcome, pos, lit };
}
