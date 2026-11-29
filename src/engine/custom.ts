import { parseLevel } from './interpreter';
import { solve } from './solver';
import type { Card, LevelDef } from './types';

/** Ein selbst gebautes Rätsel: Karte wie bei den Funki-Leveln (. F T R S L) */
export interface CustomPuzzle {
  id: string;
  map: string[];
}

export const PUZZLE_W = 6;
export const PUZZLE_H = 5;
export const PUZZLE_CHARS = '.FTRSL';
export const MAX_BONES = 3;

export function emptyPuzzle(): CustomPuzzle {
  const map = Array.from({ length: PUZZLE_H }, () => '.'.repeat(PUZZLE_W));
  map[2] = 'S' + map[2].slice(1);
  return { id: `eigen-${Date.now().toString(36)}`, map };
}

export type Check = { ok: true; def: LevelDef; steps: number } | { ok: false; why: string };

const PALETTE: Card[] = ['up', 'down', 'left', 'right', 'light'];

/** Prüft, ob das Rätsel lösbar ist, und macht daraus ein spielbares Level */
export function checkPuzzle(p: CustomPuzzle, by = ''): Check {
  const all = p.map.join('');
  if ([...all].some((c) => !PUZZLE_CHARS.includes(c))) return { ok: false, why: 'Da ist etwas Unbekanntes auf dem Feld.' };
  const starts = [...all].filter((c) => c === 'S').length;
  const bones = [...all].filter((c) => c === 'L').length;
  if (starts !== 1) return { ok: false, why: 'Stell Findus genau einmal auf das Feld.' };
  if (!bones) return { ok: false, why: 'Vergrab mindestens einen Knochen.' };
  if (bones > MAX_BONES) return { ok: false, why: `Höchstens ${MAX_BONES} Knochen, sonst wird es zu lang.` };
  const draft: LevelDef = { id: p.id, map: p.map, palette: PALETTE, slots: 40, intro: '' };
  const way = solve(parseLevel(draft), 40);
  if (!way) return { ok: false, why: 'Findus kommt nicht an alle Knochen heran. Mach einen Weg frei!' };
  const def: LevelDef = {
    id: p.id,
    map: p.map,
    palette: PALETTE,
    slots: way.length + 2,
    intro: by ? `Dieses Rätsel hat ${by} gebaut! Findest du den Weg zu allen Knochen?` : 'Ein selbst gebautes Rätsel! Findest du den Weg zu allen Knochen?',
  };
  return { ok: true, def, steps: way.length };
}

/** Nur gültige Rätsel behalten (beim Laden und beim Teilen) */
export function cleanPuzzles(raw: unknown): CustomPuzzle[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((p): p is CustomPuzzle => !!p && typeof p.id === 'string' && Array.isArray(p.map) && p.map.every((r: unknown) => typeof r === 'string'))
    .filter((p) => p.map.length >= 2 && p.map.length <= 8 && p.map.every((r) => r.length === p.map[0].length && r.length <= 10))
    .filter((p) => checkPuzzle(p).ok)
    .slice(0, 12)
    .map((p) => ({ id: p.id, map: [...p.map] }));
}
