import { describe, expect, it } from 'vitest';
import { advance, makeTask, nextTask, possibleTasks } from './tasks';
import { createWorld, place, sampleWorld } from './world';

describe('Aufgaben des Bauern', () => {
  it('nur Aufgaben, die in der Welt gehen', () => {
    const w = createWorld('leer', 'klein');
    expect(possibleTasks(w)).toEqual(['puzzle']);
    place(w, 1, 1, 'U');
    place(w, 2, 2, 'N');
    place(w, 3, 3, 'C');
    expect(possibleTasks(w)).toEqual(expect.arrayContaining(['puzzle', 'bridge', 'well', 'cow']));
    expect(possibleTasks(w)).not.toContain('herd');
  });

  it('die Beispielwelt hat Schafe hüten, Blumen und mehr', () => {
    expect(possibleTasks(sampleWorld())).toEqual(expect.arrayContaining(['herd', 'flowers', 'cow', 'well']));
  });

  it('drei verschiedene Blumen, dieselbe zählt nur einmal', () => {
    const w = sampleWorld();
    const t = makeTask('flowers', w);
    expect(advance(t, { type: 'tile', x: 3, y: 1, cell: 'F' }, w)).toBe(false);
    expect(advance(t, { type: 'tile', x: 3, y: 1, cell: 'F' }, w)).toBe(false);
    expect(advance(t, { type: 'tile', x: 2, y: 3, cell: 'F' }, w)).toBe(false);
    expect(advance(t, { type: 'tile', x: 5, y: 4, cell: 'F' }, w)).toBe(true);
  });

  it('Brunnen zählt, wenn Findus daneben steht', () => {
    const w = sampleWorld(); // Brunnen bei (4,6)
    const t = makeTask('well', w);
    expect(advance(t, { type: 'tile', x: 8, y: 8, cell: 'D' }, w)).toBe(false);
    expect(advance(t, { type: 'tile', x: 5, y: 6, cell: '.' }, w)).toBe(true);
  });

  it('Kuh anbellen, Schaf ins Gehege, Rätsel lösen', () => {
    const w = sampleWorld();
    const cow = makeTask('cow', w);
    expect(advance(cow, { type: 'bark', near: ['J'] }, w)).toBe(false);
    expect(advance(cow, { type: 'bark', near: ['J', 'C'] }, w)).toBe(true);
    const herd = makeTask('herd', w);
    expect(advance(herd, { type: 'herd', kind: 'J' }, w)).toBe(false);
    expect(advance(herd, { type: 'herd', kind: 'O' }, w)).toBe(true);
    const p = makeTask('puzzle', w);
    expect(advance(p, { type: 'puzzle' }, w)).toBe(true);
  });

  it('nie zweimal hintereinander dieselbe Aufgabe', () => {
    const w = sampleWorld();
    for (let k = 0; k < 20; k++) expect(nextTask(w, 'flowers', () => k / 20).kind).not.toBe('flowers');
  });
});
