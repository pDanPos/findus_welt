import { DELTA, isBlocked, lanternAt } from './interpreter';
import type { Command, ParsedLevel, Pos } from './types';

const SIMPLE = (c: string): c is Command => c !== 'loop' && c !== 'magic';

/** Kürzeste Lösung aus einfachen Karten (ohne Wiederhole-Karte, Breitensuche), oder null. */
export function solve(lvl: ParsedLevel, maxLen = lvl.def.slots, from?: { pos: Pos; mask: number }): Command[] | null {
  const goal = (1 << lvl.lanterns.length) - 1;
  type Node = { pos: Pos; mask: number; prog: Command[] };
  const seen = new Set<string>();
  const key = (n: { pos: Pos; mask: number }) => `${n.pos.x},${n.pos.y},${n.mask}`;
  let frontier: Node[] = [{ pos: from?.pos ?? lvl.start, mask: from?.mask ?? 0, prog: [] }];
  seen.add(key(frontier[0]));

  while (frontier.length) {
    const next: Node[] = [];
    for (const n of frontier) {
      if (n.mask === goal) return n.prog;
      if (n.prog.length >= maxLen) continue;
      for (const cmd of lvl.def.palette.filter(SIMPLE)) {
        let pos = n.pos;
        let mask = n.mask;
        if (cmd === 'light') {
          const l = lanternAt(lvl, pos);
          if (l < 0 || mask & (1 << l)) continue;
          mask |= 1 << l;
        } else {
          const d = DELTA[cmd];
          pos = { x: pos.x + d.x, y: pos.y + d.y };
          if (isBlocked(lvl, pos)) continue;
        }
        const child = { pos, mask, prog: [...n.prog, cmd] };
        const k = key(child);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push(child);
      }
    }
    frontier = next;
  }
  return null;
}

/** Felder, die eine Lösung abläuft (für die gepunktete Hilfsspur). */
export function pathOf(lvl: ParsedLevel, program: Command[], start: Pos = lvl.start): Pos[] {
  const out: Pos[] = [start];
  let pos = start;
  for (const c of program) {
    if (c === 'light') continue;
    pos = { x: pos.x + DELTA[c].x, y: pos.y + DELTA[c].y };
    out.push(pos);
  }
  return out;
}
