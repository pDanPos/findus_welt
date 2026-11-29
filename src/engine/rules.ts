import { DELTA, isBlocked, lanternAt, type RunResult, type StepEvent } from './interpreter';
import { PADS, type Dir, type ParsedLevel, type Pad, type Pos, type Rule } from './types';

/** Höchstens so viele Felder läuft Findus, dann ist Schluss */
const MAX_STEPS = 80;

const isPad = (t: string): t is Pad => (PADS as string[]).includes(t);

/**
 * Regel-Rätsel: Findus läuft von allein geradeaus. Auf jedem Feld wird geprüft,
 * ob eine Regel passt („Wenn roter Trittstein, dann hoch“); dann ändert Findus die Richtung.
 * Knochen gräbt Findus von allein aus, sobald er darüberläuft.
 * Läuft Findus im Kreis, endet der Lauf mit 'loop'.
 */
export function runRules(lvl: ParsedLevel, rules: Rule[], heading: Dir = lvl.def.heading ?? 'right'): RunResult {
  let pos: Pos = { ...lvl.start };
  let dir = heading;
  const lit = new Set<number>();
  const events: StepEvent[] = [];
  const seen = new Set<string>();
  let lastRule = -1;

  for (let step = 0; step < MAX_STEPS; step++) {
    const l = lanternAt(lvl, pos);
    if (l >= 0 && !lit.has(l)) {
      lit.add(l);
      events.push({ kind: 'light', ref: { i: -1 }, at: pos, lantern: l });
      if (lit.size === lvl.lanterns.length) return { events, outcome: 'success', pos, lit };
    }
    const key = `${pos.x},${pos.y},${dir},${lit.size}`;
    if (seen.has(key)) return { events, outcome: 'loop', pos, lit };
    seen.add(key);

    const tile = lvl.tiles[pos.y][pos.x];
    if (isPad(tile)) {
      const r = rules.findIndex((x) => x.when === tile && x.then);
      if (r >= 0) {
        dir = rules[r].then!;
        lastRule = r;
        events.push({ kind: 'turn', ref: { i: r }, at: pos, dir });
      }
    }
    const d = DELTA[dir];
    const next = { x: pos.x + d.x, y: pos.y + d.y };
    if (isBlocked(lvl, next)) {
      const ref = { i: lastRule };
      events.push({ kind: 'bump', ref, at: pos, toward: next });
      return { events, outcome: 'bump', errorRef: lastRule >= 0 ? ref : undefined, pos, lit };
    }
    pos = next;
    events.push({ kind: 'move', ref: { i: -1 }, to: pos });
  }
  return { events, outcome: 'loop', pos, lit };
}

/** Sucht passende Regeln (alle Kombinationen, die Level sind klein), oder null. */
export function solveRules(lvl: ParsedLevel, start: Rule[] = lvl.def.rules ?? []): Rule[] | null {
  const dirs = lvl.def.palette.filter((c): c is Dir => c === 'up' || c === 'down' || c === 'left' || c === 'right');
  const pads = PADS.filter((p) => lvl.tiles.some((row) => row.includes(p)));
  const options = start.map((r) => {
    const whens = r.when ? [r.when] : pads;
    return whens.flatMap((when) => [null, ...dirs].map((then) => ({ when, then }) as Rule));
  });
  const pick: Rule[] = [];
  const rec = (k: number): Rule[] | null => {
    if (k === options.length) return runRules(lvl, pick).outcome === 'success' ? [...pick] : null;
    for (const o of options[k]) {
      pick[k] = o;
      const r = rec(k + 1);
      if (r) return r;
    }
    return null;
  };
  return rec(0);
}

/** Felder, die Findus mit diesen Regeln abläuft (für die Hilfsspur) */
export function rulesPath(lvl: ParsedLevel, rules: Rule[]): Pos[] {
  return [lvl.start, ...runRules(lvl, rules).events.flatMap((e) => (e.kind === 'move' ? [e.to] : []))];
}
