import { describe, expect, it } from 'vitest';
import { ALL_LEVELS, TIERS } from '../engine/levels';
import { ALL_ITEMS, fresh, unlockedIds, type AlbumState } from './album';

const empty: AlbumState = { total: 0, solved: [], helped: 0, sparks: 0, flags: [] };

describe('Sammelalbum', () => {
  it('am Anfang nur rotes Halsband und kein Hut', () => {
    expect(unlockedIds(empty)).toEqual(['collar-rot', 'hat-ohne']);
    expect(fresh(empty, [])).toEqual([]);
  });

  it('Ids sind eindeutig', () => {
    expect(new Set(ALL_ITEMS.map((i) => i.id)).size).toBe(ALL_ITEMS.length);
  });

  it('Rätsel, Aufgaben, Lichter und Erlebnisse schalten frei', () => {
    const s: AlbumState = { total: 5, solved: TIERS[0].levels.map((l) => l.id), helped: 2, sparks: 1, flags: ['snow', 'herd'] };
    const ids = unlockedIds(s);
    expect(ids).toEqual(expect.arrayContaining(['collar-blau', 'hat-senn', 'hat-blumen', 'hat-fuehler', 'hat-muetze', 's-wiese', 's-hirte', 's-schnee', 's-funki']));
    expect(ids).not.toContain('hat-krone');
    expect(ids).not.toContain('s-wald');
  });

  it('Krone erst mit allen Funki-Rätseln', () => {
    expect(unlockedIds({ ...empty, solved: ALL_LEVELS.map((l) => l.id) })).toContain('hat-krone');
  });

  it('neu Freigeschaltetes wird nur einmal gemeldet', () => {
    const s = { ...empty, total: 3 };
    const first = fresh(s, []);
    expect(first.map((i) => i.id)).toEqual(['collar-blau', 's-knochen']);
    expect(fresh(s, first.map((i) => i.id))).toEqual([]);
  });
});
