import { describe, expect, it } from 'vitest';
import { levelFor, makeCount, makeMemory, makeTracks, starsFor } from './extra';

function rng(seed = 1) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

describe('Neue Mini-Games', () => {
  it('Memory: jedes Bild genau zweimal, mehr Paare bei höherer Stufe', () => {
    for (const level of [0, 1, 2, 3]) {
      const cards = makeMemory(level, rng(level + 1));
      expect(cards.length).toBe(2 * (4 + Math.min(level, 2)));
      const counts = new Map<string, number>();
      for (const c of cards) counts.set(c, (counts.get(c) ?? 0) + 1);
      expect([...counts.values()].every((n) => n === 2)).toBe(true);
    }
  });

  it('Spuren: die richtige Antwort ist immer dabei, Antworten eindeutig', () => {
    for (let seed = 1; seed < 30; seed++) {
      for (const r of makeTracks(seed % 4, rng(seed))) {
        expect(r.options).toContain(r.animal);
        expect(new Set(r.options).size).toBe(r.options.length);
        expect(r.options.length).toBe(seed % 4 >= 2 ? 4 : 3);
      }
    }
  });

  it('Zählen: Antwort stimmt mit dem Bild, drei verschiedene Möglichkeiten', () => {
    for (let seed = 1; seed < 40; seed++) {
      const level = seed % 4;
      for (const r of makeCount(level, rng(seed))) {
        const counted = r.things.filter((t) => t.kind === r.ask).length;
        expect(counted).toBe(r.answer);
        expect(r.options).toContain(r.answer);
        expect(new Set(r.options).size).toBe(3);
        expect(r.options.every((n) => n > 0)).toBe(true);
        expect(r.plus).toBe(level === 3);
        if (r.plus) expect(r.question).toMatch(/^\d+ \+ \d+ =$/);
      }
    }
  });

  it('Stufen und Sterne', () => {
    expect([0, 6, 15, 30].map(levelFor)).toEqual([0, 1, 2, 3]);
    expect([0, 1, 2, 3].map((m) => starsFor(m))).toEqual([3, 2, 2, 1]);
  });
});
