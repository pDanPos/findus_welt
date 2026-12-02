import { describe, expect, it } from 'vitest';
import { makeSchool, onset, openSyllables, readable, readItems, stageFor, STAGE_COUNT, sylls, WINS_PER_STAGE, wordOf, WORDS, type SchoolKind } from './school';

function rng(seed = 1) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const eachGame = (fn: (kind: SchoolKind, stage: number, seed: number) => void) => {
  for (const kind of ['lesen', 'rechnen', 'vorlesen'] as const)
    for (let stage = 0; stage <= STAGE_COUNT; stage++) for (let seed = 1; seed < 40; seed++) fn(kind, stage, seed);
};

describe('Lesen und Rechnen', () => {
  it('Stufen steigen alle zwei guten Runden, höchstens Stufe 6', () => {
    expect([0, 1, 2, 3, 4, 10, 11, 99].map((w) => stageFor(w))).toEqual([0, 0, 1, 1, 2, 5, 5, 5]);
    expect([0, 3, 4, 99].map((w) => stageFor(w, 'vorlesen'))).toEqual([0, 1, 2, 2]);
  });

  it('jede Runde: Antwort ist dabei, Knöpfe verschieden', () => {
    eachGame((kind, stage, seed) => {
      const game = makeSchool(kind, stage * WINS_PER_STAGE, rng(seed));
      expect(game.rounds.length).toBe(kind === 'vorlesen' ? 5 : 4);
      for (const r of game.rounds) {
        const ids = r.options.map((o) => o.id);
        expect(ids).toContain(r.answer);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.length).toBeGreaterThanOrEqual(2);
        expect(r.say.length).toBeGreaterThan(0);
      }
    });
  });

  it('Rechnen: Zahlen zwischen 0 und 20, Ergebnis stimmt', () => {
    eachGame((kind, stage, seed) => {
      if (kind !== 'rechnen') return;
      for (const r of makeSchool(kind, stage * WINS_PER_STAGE, rng(seed)).rounds) {
        for (const o of r.options) {
          const n = Number(o.label);
          expect(n).toBeGreaterThanOrEqual(0);
          expect(n).toBeLessThanOrEqual(20);
        }
        const s = r.show;
        if (s.kind === 'pics') expect(String(s.op === '+' ? s.a + s.b : s.a - s.b)).toBe(r.answer);
        if (s.kind === 'dots') expect(String(s.n)).toBe(r.answer);
        if (s.kind === 'term') {
          const [left] = s.text.split('=');
          if (!s.text.includes('?') || left.includes('?')) continue;
          const [a, op, b] = left.trim().split(' ');
          expect(String(op === '+' ? +a + +b : +a - +b)).toBe(r.answer);
        }
      }
    });
  });

  it('Rechnen bis 10 bleibt bis 10, Zehnerübergang erst ganz oben', () => {
    for (let seed = 1; seed < 80; seed++) {
      for (const stage of [0, 1, 2, 3]) {
        for (const r of makeSchool('rechnen', stage * WINS_PER_STAGE, rng(seed)).rounds) expect(Number(r.answer)).toBeLessThanOrEqual(10);
      }
      for (const r of makeSchool('rechnen', 5 * WINS_PER_STAGE, rng(seed)).rounds) {
        if (r.show.kind !== 'term') continue;
        const [a, op, b] = r.show.text.split(' ');
        // Übergang: die Einer reichen nicht
        if (op === '+') expect(+a + +b).toBeGreaterThan(10);
        else expect(+b).toBeGreaterThan(+a - 10);
      }
    }
  });

  it('Lesen: Findus verrät beim Lesen das Wort nicht', () => {
    eachGame((kind, stage, seed) => {
      if (kind !== 'lesen' || stage < 3) return;
      for (const r of makeSchool(kind, stage * WINS_PER_STAGE, rng(seed)).rounds) {
        if (r.show.kind === 'sentence') expect(r.say).not.toContain(r.show.text);
        if (r.show.kind === 'word') expect(r.say.toLowerCase()).not.toContain(r.show.text.toLowerCase());
        if (r.show.kind === 'picture' && stage === 3) {
          for (const o of r.options) expect(r.say.toLowerCase()).not.toContain(o.label!.toLowerCase());
        }
      }
    });
  });

  it('Lesen: Silben und Anfangsbuchstaben stimmen', () => {
    for (const w of WORDS) expect(sylls(w).join('')).toBe(wordOf(w));
    for (let seed = 1; seed < 40; seed++) {
      for (const r of makeSchool('lesen', 0, rng(seed)).rounds) {
        expect(r.options.length).toBe(3);
        expect(r.say.startsWith(r.answer)).toBe(true);
      }
      for (const r of makeSchool('lesen', 2 * WINS_PER_STAGE, rng(seed)).rounds) {
        if (r.show.kind !== 'picture' || !r.show.parts) throw new Error('Silben fehlen');
        expect(r.show.parts.filter((p) => p === null).length).toBe(1);
        const word = r.show.parts.map((p) => p ?? r.answer).join('');
        expect(WORDS.some((w) => wordOf(w) === word)).toBe(true);
      }
    }
    expect(onset({ s: 'Schuh' })).toBeNull();
    expect(onset({ s: 'Ei' })).toBeNull();
    expect(onset({ s: 'Ma-us' })).toBe('M');
  });

  it('in einem Spiel kommt kein Wort und keine Aufgabe doppelt', () => {
    eachGame((kind, stage, seed) => {
      const rounds = makeSchool(kind, stage * WINS_PER_STAGE, rng(seed)).rounds;
      const keys = rounds.map((r) => JSON.stringify(r.show) + r.answer + r.say);
      expect(new Set(keys).size).toBe(keys.length);
    });
  });

  it('Rechnen: nur die Rechnung, keine Textaufgabe, immer drei Antworten', () => {
    eachGame((kind, stage, seed) => {
      if (kind !== 'rechnen') return;
      for (const r of makeSchool(kind, stage * WINS_PER_STAGE, rng(seed)).rounds) {
        expect(r.options.length).toBe(3);
        if (r.show.kind === 'pics') {
          expect(r.show.term).toMatch(/^\d+ [+−] \d+ =$/);
          expect(r.bubble).toBe('');
        }
        if (r.show.kind === 'term') expect(r.bubble).toBe('');
      }
    });
  });

  it('Vorlesen: Silben aus den gelernten Buchstaben', () => {
    const set = (l: string) => new Set([...l]);
    expect(openSyllables(set('LE'))).toEqual(expect.arrayContaining(['Le', 'le']));
    expect(openSyllables(set('MA'))).toEqual(expect.arrayContaining(['Ma', 'ma', 'Am', 'am']));
    expect(readItems(2, set('MA')).map((p) => p.join(''))).toContain('Mama');
    expect(readItems(2, set('MA')).find((p) => p.join('') === 'Mama')).toEqual(['Ma', 'ma']);
    for (const letters of ['MA', 'LE', 'MAOLI', 'MAOLINSTERU']) {
      for (let stage = 0; stage < 3; stage++) {
        for (let seed = 1; seed < 20; seed++) {
          const game = makeSchool('vorlesen', stage * WINS_PER_STAGE, rng(seed), [...letters]);
          expect(game.rounds.length).toBe(5);
          for (const r of game.rounds) {
            if (r.show.kind !== 'read') throw new Error('kein Vorlesen');
            expect(readable(r.show.parts.join(''), set(letters))).toBe(true);
            expect(r.confirm).toBe(true);
            expect(r.answer).toBe('ok');
            expect(r.show.parts.join('').length).toBeGreaterThanOrEqual(2);
            if (stage === 0) expect(r.show.parts.join('').length).toBe(2);
          }
        }
      }
    }
  });

  it('Vorlesen ohne Selbstlaut: übt mit dem ganzen ABC statt zu hängen', () => {
    const game = makeSchool('vorlesen', 0, rng(3), ['M', 'L']);
    expect(game.rounds.length).toBe(5);
  });

  it('Lesen richtet sich nach den gelernten Buchstaben', () => {
    const letters = [...'MAOLINSTERUHFB'];
    const known = new Set(letters);
    for (let seed = 1; seed < 30; seed++) {
      for (const stage of [0, 2, 3, 4]) {
        for (const r of makeSchool('lesen', stage * WINS_PER_STAGE, rng(seed), letters).rounds) {
          if (stage === 0) {
            expect(known.has(r.answer)).toBe(true);
            for (const o of r.options) expect(known.has(o.id)).toBe(true);
          }
          if (stage === 3) expect(readable(r.answer.replace(/-/g, ''), known)).toBe(true);
          if (stage === 4 && r.show.kind === 'word') expect(readable(r.show.text, known)).toBe(true);
        }
      }
    }
  });
});
