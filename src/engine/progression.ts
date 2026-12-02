import { generateLevel, generatedSolved, GEN_TIER, isGenerated } from './generator';
import { ALL_LEVELS, tierOf } from './levels';
import type { LevelDef, Tier } from './types';

/**
 * Welches Rätsel öffnet das nächste „?“?
 * Immer das erste noch ungelöste, damit es Schritt für Schritt schwerer wird.
 * Ist alles gelöst, baut der Computer neue Rätsel (gen-1, gen-2, ...), die langsam schwerer werden.
 * Ein nicht geschafftes neues Rätsel kommt wieder, bis es gelöst ist.
 */
export function nextLevel(solved: ReadonlySet<string> | string[]): LevelDef {
  const done = solved instanceof Set ? solved : new Set(solved);
  const open = ALL_LEVELS.find((l) => !done.has(l.id));
  if (open) return open;
  return generateLevel(generatedSolved(done) + 1);
}

/** Stufe eines Rätsels, auch für die gebauten */
export const tierFor = (id: string): Tier | undefined => (isGenerated(id) ? GEN_TIER : tierOf(id));

/** Wie weit das Kind ist (0 bis 1) */
export function progress(solved: ReadonlySet<string> | string[]): number {
  const done = solved instanceof Set ? solved : new Set(solved);
  return ALL_LEVELS.filter((l) => done.has(l.id)).length / ALL_LEVELS.length;
}
