import { describe, expect, it } from 'vitest';
import { parseLevel, run, slotsUsed } from './interpreter';
import { ALL_LEVELS, ENDLESS, FLUSS, HOEHLE, PROFI, SCHREIB, TIERS, WALD, WIESE } from './levels';
import { nextLevel, progress } from './progression';
import { parsePy, pyText } from './python';
import { runRules } from './rules';
import { solve } from './solver';
import { LOOP_BODY_MAX, LOOP_MAX, LOOP_MIN, MAGIC_MAX, isLoop } from './types';

describe('alle Rätsel', () => {
  for (const def of ALL_LEVELS) {
    it(`${def.id} lässt sich einlesen und ist lösbar`, () => {
      const lvl = parseLevel(def);
      if (def.mode === 'rules') {
        const sol = def.solutionRules!;
        expect(sol.length).toBe(def.rules!.length);
        for (const r of sol) if (r.then) expect(def.palette).toContain(r.then);
        expect(runRules(lvl, sol).outcome).toBe('success');
      } else if (def.mode === 'code') {
        const sol = def.solutionCode!;
        expect(sol.length).toBeLessThanOrEqual(def.slots);
        for (const l of sol) expect(def.palette).toContain(l.cmd === 'for' ? 'loop' : l.cmd);
        const parsed = parsePy(sol);
        expect(parsed.error).toBeUndefined();
        expect(run(lvl, parsed.program).outcome).toBe('success');
      } else if (def.solution) {
        expect(slotsUsed(def.solution)).toBeLessThanOrEqual(def.slots);
        for (const b of def.solution) {
          if (isLoop(b)) {
            expect(b.repeat).toBeGreaterThanOrEqual(LOOP_MIN);
            expect(b.repeat).toBeLessThanOrEqual(LOOP_MAX);
            expect(b.body.length).toBeLessThanOrEqual(LOOP_BODY_MAX);
          }
        }
        const magic = def.solutionMagic ?? [];
        expect(magic.length).toBeLessThanOrEqual(MAGIC_MAX);
        expect(run(lvl, def.solution, { magic }).outcome).toBe('success');
      } else {
        const sol = solve(lvl);
        expect(sol).not.toBeNull();
        expect(run(lvl, sol!).outcome).toBe('success');
      }
    });
  }

  it('IDs sind eindeutig', () => {
    const ids = ALL_LEVELS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('jede Ansage spricht von Knochen statt Laternen', () => {
    for (const d of ALL_LEVELS) expect(d.intro, d.id).not.toMatch(/Laterne|Funki|fliege/);
  });
});

describe('Schwierigkeit', () => {
  it('die Stufen kommen in der Reihenfolge der Funki-Welten', () => {
    expect(TIERS.map((t) => t.id)).toEqual(['wiese', 'wald', 'hoehle', 'fluss', 'schreib', 'profi']);
  });

  it('Schleifen-Rätsel lassen sich ohne Schleife nicht in die erlaubten Zeilen packen', () => {
    for (const def of [...WALD, ...PROFI]) {
      const sol = solve(parseLevel(def), 40);
      expect(sol, def.id).not.toBeNull();
      expect(sol!.length, def.id).toBeGreaterThan(def.slots);
    }
  });

  it('Profi-Level brauchen mehr Zeilen als die Level aus Welt 6', () => {
    const avg = (ls: typeof SCHREIB) => ls.reduce((n, l) => n + l.solutionCode!.length, 0) / ls.length;
    expect(avg(PROFI)).toBeGreaterThan(avg(SCHREIB));
  });

  it('nach allem Gelösten kommen nur noch Welt-6- und Profi-Rätsel', () => {
    const all = ALL_LEVELS.map((l) => l.id);
    for (let k = 0; k < 20; k++) {
      const l = nextLevel(all, undefined, () => k / 20);
      expect(ENDLESS).toContain(l);
    }
    expect(progress(all)).toBe(1);
  });

  it('das nächste Rätsel ist immer das erste ungelöste', () => {
    expect(nextLevel([]).id).toBe('wiese-1');
    expect(nextLevel(['wiese-1', 'wiese-2']).id).toBe('wiese-3');
    expect(nextLevel(WIESE.map((l) => l.id)).id).toBe('wald-1');
  });

  it('dasselbe Endlos-Rätsel kommt nicht zweimal hintereinander', () => {
    const all = ALL_LEVELS.map((l) => l.id);
    const first = nextLevel(all, undefined, () => 0);
    expect(nextLevel(all, first.id, () => 0).id).not.toBe(first.id);
  });
});

describe('Fehler-such-Rätsel', () => {
  it('wiese-5 startet mit einem Fehler', () => {
    const def = WIESE[4];
    expect(run(parseLevel(def), def.prefilled!).outcome).toBe('bump');
  });
  it('wald-6 hört zu früh auf', () => {
    const def = WALD[5];
    expect(run(parseLevel(def), def.prefilled!).outcome).toBe('unfinished');
  });
  it('hoehle-5 hat eine falsche Zauberkiste', () => {
    const def = HOEHLE[4];
    expect(run(parseLevel(def), def.prefilled!, { magic: def.prefilledMagic }).outcome).not.toBe('success');
  });
  it('fluss-5 hat eine falsche Regel', () => {
    const def = FLUSS[4];
    expect(runRules(parseLevel(def), def.rules!).outcome).not.toBe('success');
  });
  it('profi-4 hat zwei Fehler: falsche Zahl und falsch eingerückt', () => {
    const def = PROFI[3];
    const pre = parsePy(def.prefilledCode!);
    expect(run(parseLevel(def), pre.program).outcome).toBe('unfinished');
    expect(pyText(def.prefilledCode!)).toContain('range(2)');
    const diff = def.prefilledCode!.filter((l, n) => JSON.stringify(l) !== JSON.stringify(def.solutionCode![n]));
    expect(diff.length).toBe(2);
  });
});

describe('Python-Zeilen', () => {
  it('Einrück-Fehler werden erkannt', () => {
    expect(parsePy([{ cmd: 'right', indent: 1 }]).error?.kind).toBe('indent');
    expect(parsePy([{ cmd: 'for', indent: 0, repeat: 2 }]).error?.kind).toBe('emptyFor');
  });
  it('graben() statt licht()', () => {
    expect(pyText(SCHREIB[0].solutionCode!)).toBe('rechts()\nrechts()\ngraben()');
  });
});
