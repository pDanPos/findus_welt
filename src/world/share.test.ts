import { describe, expect, it } from 'vitest';
import { decodeWorld, encodeWorld, packRuns, unpackRuns } from './share';
import { createWorld, place, sampleWorld } from './world';

describe('Welten teilen', () => {
  it('Reihen werden zusammengefasst und wieder ausgepackt', () => {
    for (const s of ['', 'abc', 'PPPPPPP..T', '.'.repeat(384), 'xxxxyyyy*'.replace('*', 'z')]) expect(unpackRuns(packRuns(s))).toBe(s);
    expect(packRuns('PPPPPPPPPPPPPPP')).toBe('*P0f');
  });

  it('Beispielwelt hin und zurück, Code ist kurz', () => {
    const w = sampleWorld();
    const code = encodeWorld(w);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(code.length).toBeLessThan(400);
    const back = decodeWorld(code)!;
    expect(back.rows).toEqual(w.rows);
    expect(back.start).toEqual(w.start);
    expect(back.name).toBe('Findus’ Dorf');
    expect(back.id).not.toBe(w.id);
  });

  it('Drehungen, Umlaute und Rätsel kommen mit, auch aus einem ganzen Link', () => {
    const w = createWorld('Größte Welt für Lea & Tim', 'gross');
    place(w, 3, 3, 'H', 2);
    w.puzzles = [{ id: 'x', map: ['S..L', '.T..', '...L'] }];
    const back = decodeWorld(`https://example.org/findus_welt/#w=${encodeWorld(w)}`)!;
    expect(back.name).toBe('Größte Welt für Lea & Tim');
    expect(back.turns![3][3]).toBe('2');
    expect(back.puzzles![0].map).toEqual(['S..L', '.T..', '...L']);
  });

  it('kaputte Codes geben null', () => {
    expect(decodeWorld('')).toBeNull();
    expect(decodeWorld('hallo')).toBeNull();
    expect(decodeWorld('#w=' + btoa('v2|x'))).toBeNull();
  });
});
