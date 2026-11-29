import { describe, expect, it } from 'vitest';
import { spawnAnimals, stepAnimal } from './animals';
import { createWorld, place } from './world';

/** Kleiner fester Zufall, damit die Tests immer gleich laufen */
function rng(seed = 1) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Zaunring von (2,2) bis (7,6), optional mit einer Lücke */
function pen(gap = false) {
  const w = createWorld('Weide', 'mittel');
  for (let x = 2; x <= 7; x++) {
    place(w, x, 2, 'Z');
    place(w, x, 6, 'Z');
  }
  for (let y = 2; y <= 6; y++) {
    place(w, 2, y, 'Z');
    place(w, 7, y, 'Z');
  }
  if (gap) place(w, 7, 4, '.');
  return w;
}

const run = (w: ReturnType<typeof pen>, steps: number, seed = 7) => {
  const r = rng(seed);
  const animals = spawnAnimals(w, r);
  const seen: { x: number; y: number }[] = [];
  for (let k = 0; k < steps; k++) {
    for (const a of animals) {
      stepAnimal(a, w, 1 / 20, [], r);
      seen.push({ x: a.x, y: a.y });
    }
  }
  return { animals, seen };
};

describe('Tiere', () => {
  it('jedes Tier-Feld wird ein Tier', () => {
    const w = createWorld('Test', 'klein');
    place(w, 1, 1, 'C');
    place(w, 2, 1, 'O');
    place(w, 3, 1, 'J');
    expect(spawnAnimals(w).map((a) => a.kind)).toEqual(['C', 'O', 'J']);
  });

  it('im geschlossenen Zaun bleiben Kuh, Schaf und Huhn drin', () => {
    const w = pen();
    place(w, 4, 4, 'C');
    place(w, 5, 3, 'O');
    place(w, 3, 5, 'J');
    const { seen } = run(w, 6000);
    for (const p of seen) {
      expect(p.x).toBeGreaterThan(3);
      expect(p.x).toBeLessThan(7);
      expect(p.y).toBeGreaterThan(3);
      expect(p.y).toBeLessThan(6);
    }
  });

  it('sie laufen wirklich herum', () => {
    const w = pen();
    place(w, 4, 4, 'J');
    const { seen } = run(w, 3000);
    const xs = seen.map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(1);
  });

  it('ist der Zaun offen, kommen sie auch hinaus', () => {
    const w = pen(true);
    place(w, 5, 4, 'J');
    const { seen } = run(w, 20000, 3);
    expect(seen.some((p) => p.x > 8 || p.y > 7 || p.y < 2)).toBe(true);
  });

  it('außerhalb eines Zauns dürfen sie überall hin', () => {
    const w = pen();
    place(w, 12, 8, 'C');
    const [cow] = spawnAnimals(w);
    expect(cow.pasture.size).toBeGreaterThan(100);
    expect(cow.pasture.has('4,4')).toBe(false);
  });

  it('sie halten Abstand zu Findus', () => {
    const w = createWorld('Test', 'klein');
    place(w, 5, 4, 'J');
    const r = rng(5);
    const [hen] = spawnAnimals(w, r);
    hen.wait = 0;
    hen.target = { x: 8.5, y: 4.5 };
    hen.heading = Math.PI / 2;
    const findus = { x: 6.2, y: 4.5, r: 0.32 };
    for (let k = 0; k < 100; k++) stepAnimal(hen, w, 1 / 20, [findus], r);
    expect(Math.hypot(hen.x - findus.x, hen.y - findus.y)).toBeGreaterThanOrEqual(0.32 + 0.12 - 0.01);
  });
});
