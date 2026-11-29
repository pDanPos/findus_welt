import { ALL_LEVELS, ENDLESS } from './levels';
import type { LevelDef } from './types';

/**
 * Welches Rätsel öffnet das nächste „?“?
 * Immer das erste noch ungelöste, damit es Schritt für Schritt schwerer wird.
 * Ist alles gelöst, kommt ein zufälliges Rätsel aus Welt 6 oder den Profi-Leveln,
 * aber nicht dasselbe wie zuletzt.
 */
export function nextLevel(solved: ReadonlySet<string> | string[], last?: string, rnd: () => number = Math.random): LevelDef {
  const done = solved instanceof Set ? solved : new Set(solved);
  const open = ALL_LEVELS.find((l) => !done.has(l.id));
  if (open) return open;
  const pool = ENDLESS.filter((l) => l.id !== last);
  return pool[Math.floor(rnd() * pool.length) % pool.length];
}

/** Wie weit das Kind ist (0 bis 1) */
export function progress(solved: ReadonlySet<string> | string[]): number {
  const done = solved instanceof Set ? solved : new Set(solved);
  return ALL_LEVELS.filter((l) => done.has(l.id)).length / ALL_LEVELS.length;
}
