import { describe, expect, it } from 'vitest';
import { generateLevel, genDifficulty, genIndex, GEN_TIER } from './generator';
import { parseLevel, run } from './interpreter';
import { tierFor } from './progression';
import { parsePy } from './python';
import { solve } from './solver';

const N = 120;
const levels = Array.from({ length: N }, (_, k) => generateLevel(k + 1));

describe('gebaute Rätsel', () => {
  it('jedes ist mit seiner Lösung lösbar und passt in die Zeilen', () => {
    for (const def of levels) {
      const lvl = parseLevel(def);
      expect(def.mode).toBe('code');
      expect(def.solutionCode!.length, def.id).toBeLessThanOrEqual(def.slots);
      for (const l of def.solutionCode!) expect(def.palette).toContain(l.cmd === 'for' ? 'loop' : l.cmd);
      const p = parsePy(def.solutionCode!);
      expect(p.error).toBeUndefined();
      expect(run(lvl, p.program).outcome, def.id).toBe('success');
      expect(lvl.width).toBeLessThanOrEqual(10);
      expect(lvl.height).toBeLessThanOrEqual(5);
      expect(lvl.lanterns.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('ohne for geht es nicht', () => {
    for (const def of levels) expect(solve(parseLevel(def), def.slots), def.id).toBeNull();
  });

  it('gleiche Nummer, gleiches Rätsel; verschiedene Nummern, verschiedene Rätsel', () => {
    expect(generateLevel(7)).toEqual(generateLevel(7));
    const maps = new Set(levels.map((l) => l.map.join('/')));
    expect(maps.size).toBeGreaterThan(N * 0.9);
  });

  it('Fehler-such-Rätsel starten mit einem Fehler', () => {
    const bugs = levels.filter((l) => l.prefilledCode);
    expect(bugs.length).toBeGreaterThan(5);
    for (const def of bugs) {
      const p = parsePy(def.prefilledCode!);
      expect(!!p.error || run(parseLevel(def), p.program).outcome !== 'success', def.id).toBe(true);
    }
  });

  it('werden mit der Nummer schwerer', () => {
    const avg = (from: number, to: number) => {
      const ls = levels.slice(from, to);
      return ls.reduce((n, l) => n + l.solutionCode!.length, 0) / ls.length;
    };
    expect(genDifficulty(1)).toBe(0);
    expect(genDifficulty(100)).toBe(3);
    expect(avg(60, 120)).toBeGreaterThan(avg(0, 5));
  });

  it('Nummer und Stufe', () => {
    expect(genIndex('gen-12')).toBe(12);
    expect(genIndex('wiese-1')).toBe(0);
    expect(tierFor('gen-3')).toBe(GEN_TIER);
    expect(tierFor('wiese-1')?.id).toBe('wiese');
  });

  it('Ansagen sprechen von Knochen', () => {
    for (const d of levels) expect(d.intro).toMatch(/Knochen|Fehler/);
  });
});
