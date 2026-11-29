import { describe, expect, it } from 'vitest';
import { blocked, buryBone, MAX_BONES, createWorld, moveStart, pickSpawn, place, reachable, rotate, sampleWorld, sanitize, slide, turnAt } from './world';
import { spawnAnimals } from './animals';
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

describe('Knochen', () => {
  it('werden vergraben, gespeichert und begrenzt', () => {
    const w = createWorld('Garten');
    buryBone(w, { x: 3.456, y: 2.5 });
    expect(w.bones).toEqual([[3.46, 2.5]]);
    for (let k = 0; k < MAX_BONES + 5; k++) buryBone(w, { x: k % 10, y: 1 });
    expect(w.bones!.length).toBe(MAX_BONES);
    const back = sanitize(JSON.parse(JSON.stringify({ ...w, bones: [...w.bones!, ['x', 1], 5] })));
    expect(back?.bones?.length).toBe(MAX_BONES);
  });
});

describe('Drehen', () => {
  it('setzt Gegenstände mit Drehung und dreht sie weiter', () => {
    const w = createWorld('klein');
    expect(place(w, 2, 2, 'H', 1)).toBe(true);
    expect(turnAt(w, 2, 2)).toBe(1);
    expect(place(w, 2, 2, 'H', 1)).toBe(false);
    expect(place(w, 2, 2, 'H', 3)).toBe(true);
    expect(turnAt(w, 2, 2)).toBe(3);
    expect(rotate(w, 2, 2)).toBe(true);
    expect(turnAt(w, 2, 2)).toBe(0);
    expect(rotate(w, 4, 4)).toBe(false);
    expect(turnAt(w, 4, 4)).toBe(0);
  });
  it('Drehung bleibt beim Speichern erhalten', () => {
    const w = createWorld('klein');
    place(w, 1, 1, 'K', 2);
    const back = sanitize(JSON.parse(JSON.stringify(w)));
    expect(back && turnAt(back, 1, 1)).toBe(2);
  });
  it('alte Welten ohne Drehung laden mit Drehung 0', () => {
    const w = sampleWorld();
    const back = sanitize({ ...w, turns: undefined });
    expect(back && turnAt(back, 2, 2)).toBe(0);
  });
});

describe('Beispielwelt', () => {
  it('hat Kühe, Schafe und Hühner, das Schafgehege ist zu', () => {
    const animals = spawnAnimals(sampleWorld(), () => 0.5);
    expect(new Set(animals.map((a) => a.kind))).toEqual(new Set(['C', 'O', 'J', 'X']));
    const pen = animals.find((a) => Math.floor(a.x) === 11 && Math.floor(a.y) === 9)!;
    expect(pen.pasture.size).toBe(3);
  });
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
  const R = 0.32;
  it('Findus gleitet an einer Mauer entlang', () => {
    const w = createWorld('Test', 'klein');
    place(w, 3, 2, 'M');
    const p = slide(w, { x: 2.5, y: 2.5 }, { x: 2.8, y: 2.7 }, R);
    expect(p.x).toBeLessThan(2.75);
    expect(p.y).toBeGreaterThan(2.65); // gleitet weiter in y
  });
  it('der Rand hält Findus auf', () => {
    const w = createWorld('Test', 'klein');
    expect(slide(w, { x: 0.5, y: 0.5 }, { x: 0.1, y: 0.5 }, R).x).toBeGreaterThanOrEqual(R - 0.001);
  });
  it('an einer Laterne kann Findus im selben Feld vorbeilaufen', () => {
    const w = createWorld('Test', 'klein');
    place(w, 3, 2, 'L');
    // Gerade nach rechts, knapp oberhalb der Laterne (die in der Feldmitte steht)
    const p = slide(w, { x: 1.5, y: 2.05 }, { x: 5.5, y: 2.05 }, R);
    expect(p.x).toBeCloseTo(5.5);
  });
  it('direkt auf die Laterne zu: Findus bleibt am Pfosten stehen, nicht am Feldrand', () => {
    const w = createWorld('Test', 'klein');
    place(w, 3, 2, 'L');
    const p = slide(w, { x: 1.5, y: 2.5 }, { x: 5.5, y: 2.5 }, R);
    expect(p.x).toBeGreaterThan(3.0);
    expect(p.x).toBeLessThan(3.5);
  });
  it('am Baum gleitet Findus seitlich am Stamm vorbei', () => {
    const w = createWorld('Test', 'klein');
    place(w, 3, 2, 'T');
    const p = slide(w, { x: 1.5, y: 2.4 }, { x: 5.5, y: 2.4 }, R);
    expect(p.x).toBeGreaterThan(4);
  });
  it('Wasser sperrt das ganze Feld', () => {
    const w = createWorld('Test', 'klein');
    place(w, 3, 2, 'W');
    const p = slide(w, { x: 1.5, y: 2.5 }, { x: 5.5, y: 2.5 }, R);
    expect(p.x).toBeCloseTo(3 - R, 2);
  });
  it('durch eine Mauerreihe kommt Findus nicht hindurch, auch nicht schnell', () => {
    const w = createWorld('Test', 'klein');
    for (let x = 0; x < 12; x++) place(w, x, 3, 'Z');
    const p = slide(w, { x: 5.5, y: 2.5 }, { x: 5.5, y: 5.5 }, R);
    expect(p.y).toBeLessThan(3.5);
  });
  it('steckt Findus nach dem Umbauen in einem Gegenstand, wird er herausgeschoben', () => {
    const w = createWorld('Test', 'klein');
    place(w, 3, 2, 'R');
    const p = slide(w, { x: 3.45, y: 2.5 }, { x: 3.45, y: 2.5 }, R);
    expect(Math.hypot(p.x - 3.5, p.y - 2.5)).toBeGreaterThanOrEqual(0.3 + R - 0.01);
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
