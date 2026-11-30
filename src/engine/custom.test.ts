import { describe, expect, it } from 'vitest';
import { checkPuzzle, cleanPuzzles, emptyPuzzle } from './custom';

describe('Selbst gebaute Rätsel', () => {
  it('leeres Rätsel braucht noch einen Knochen', () => {
    const r = checkPuzzle(emptyPuzzle());
    expect(r.ok).toBe(false);
  });

  it('lösbares Rätsel wird zum Level mit passender Kartenzahl', () => {
    const r = checkPuzzle({ id: 'a', map: ['S..L', '.T..', '...L'] }, 'Lea');
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.steps).toBe(7); // 3 rechts, graben, 2 runter, graben
      expect(r.def.slots).toBe(r.steps + 2);
      expect(r.def.intro).toContain('Lea');
    }
  });

  it('eingesperrter Knochen, zwei Findus oder zu viele Knochen gehen nicht', () => {
    expect(checkPuzzle({ id: 'b', map: ['S.T.', '..TL', '..TT'] }).ok).toBe(false);
    expect(checkPuzzle({ id: 'c', map: ['S..L', 'S...'] }).ok).toBe(false);
    expect(checkPuzzle({ id: 'd', map: ['SLLLL'] }).ok).toBe(false);
  });

  it('beim Laden bleiben nur gültige Rätsel', () => {
    const list = cleanPuzzles([{ id: 'ok', map: ['S.L'] , }, { id: 'x', map: ['S..'] }, 'quatsch', { id: 'y', map: ['S?L'] }]);
    expect(list.map((p) => p.id)).toEqual([]);
    expect(cleanPuzzles([{ id: 'ok', map: ['S.L', '...'] }]).map((p) => p.id)).toEqual(['ok']);
  });
});
