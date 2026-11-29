import { describe, expect, it } from 'vitest';
import { blocked, createWorld, moveStart, pickSpawn, place, reachable, sampleWorld, sanitize, slide } from './world';
import { ELEMENTS } from './elements';

describe('Welt bauen', () => {
  it('eine neue Welt ist eine leere Wiese', () => {
    const w = createWorld('Test', 'klein');
    expect(w.rows.length).toBe(9);
    expect(w.rows.every((r) => r === '.'.repeat(12))).toBe(true);
  });

  it('Bausteine setzen, aber nichts Festes auf Findus', () => {
    const w = createWorld('Test', 'klein');
    expect(place(w, 0, 0, 'T')).toBe(true);
    expect(w.rows[0][0]).toBe('T');
    expect(place(w, w.start.x, w.start.y, 'H')).toBe(false);
    expect(place(w, w.start.x, w.start.y, 'F')).toBe(true);
    expect(place(w, 99, 0, 'T')).toBe(false);
  });

  it('Findus kann nur auf begehbare Felder gestellt werden', () => {
    const w = createWorld('Test', 'klein');
    place(w, 1, 1, 'W');
    expect(moveStart(w, 1, 1)).toBe(false);
    expect(moveStart(w, 2, 1)).toBe(true);
  });

  it('jeder Baustein hat ein eigenes Zeichen', () => {
    expect(new Set(ELEMENTS.map((e) => e.id)).size).toBe(ELEMENTS.length);
  });
});

describe('Beispielwelt', () => {
  it('alle Zeilen gleich lang, Findus steht frei', () => {
    const w = sampleWorld();
    expect(new Set(w.rows.map((r) => r.length)).size).toBe(1);
    expect(blocked(w, w.start.x, w.start.y)).toBe(false);
    expect(sanitize(w)?.rows).toEqual(w.rows);
  });
  it('viel Platz zum Laufen', () => {
    expect(reachable(sampleWorld()).size).toBeGreaterThan(80);
  });
});

describe('„?“ erscheinen', () => {
  it('erreichbar, nicht direkt bei Findus und nicht neben einem anderen', () => {
    const w = sampleWorld();
    const reach = reachable(w);
    const taken = [{ x: 3, y: 3 }];
    for (let k = 0; k < 30; k++) {
      const p = pickSpawn(w, { x: 7.5, y: 7.5 }, taken, () => k / 30)!;
      expect(reach.has(`${p.x},${p.y}`)).toBe(true);
      expect(Math.hypot(p.x + 0.5 - 7.5, p.y + 0.5 - 7.5)).toBeGreaterThanOrEqual(1.2);
      expect(Math.abs(p.x - 3) + Math.abs(p.y - 3)).toBeGreaterThanOrEqual(3);
    }
  });
  it('am liebsten vor Findus, damit man es sieht', () => {
    const w = createWorld('Test', 'mittel');
    for (let k = 0; k < 20; k++) {
      const p = pickSpawn(w, { x: 8.5, y: 6.5 }, [], () => k / 20, Math.PI / 2)!;
      expect(p.x + 0.5).toBeGreaterThan(8.5);
    }
  });
  it('eingemauert: kein Platz, kein „?“', () => {
    const w = createWorld('Test', 'klein');
    w.rows = w.rows.map(() => 'M'.repeat(12));
    w.rows[4] = 'MMMMM.MMMMMM';
    expect(pickSpawn(w, { x: 5.5, y: 4.5 }, [])).toBeNull();
  });
});

describe('Laufen', () => {
  it('Findus gleitet an einer Mauer entlang', () => {
    const w = createWorld('Test', 'klein');
    place(w, 3, 2, 'M');
    const p = slide(w, { x: 2.5, y: 2.5 }, { x: 2.8, y: 2.7 }, 0.35);
    expect(p.x).toBe(2.5);
    expect(p.y).toBeCloseTo(2.7);
  });
  it('der Rand hält Findus auf', () => {
    const w = createWorld('Test', 'klein');
    expect(slide(w, { x: 0.5, y: 0.5 }, { x: 0.2, y: 0.5 }, 0.35)).toEqual({ x: 0.5, y: 0.5 });
  });
});

describe('Speichern', () => {
  it('kaputte Daten werden repariert oder verworfen', () => {
    expect(sanitize(null)).toBeNull();
    const w = sanitize({ id: 'x', rows: ['T?', 'TT.'], start: { x: 0, y: 0 } })!;
    expect(w.rows).toEqual(['T..', 'TT.']);
    expect(blocked(w, w.start.x, w.start.y)).toBe(false);
  });
});
