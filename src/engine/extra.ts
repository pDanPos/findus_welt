/**
 * Neue Mini-Game-Arten neben den Funki-Rätseln: Memory, Spuren lesen und Zählen.
 * `level` (0 bis 3) wächst mit der Zahl der gelösten Rätsel.
 */
export type ExtraKind = 'memory' | 'tracks' | 'count';
export const EXTRA_KINDS: ExtraKind[] = ['memory', 'tracks', 'count'];

/** Tiere und Dinge für die Mini-Games (Zeichen wie im Bauplatz) */
export type Thing = 'C' | 'O' | 'J' | 'X' | 'T' | 'H' | 'F' | 'N' | 'G' | 'E' | 'Q' | 'f' | 'S' | 'A';
export const ANIMAL_NAMES = { C: ['Kuh', 'Kühe'], O: ['Schaf', 'Schafe'], J: ['Huhn', 'Hühner'], X: ['Ente', 'Enten'] } as const;
export type TrackAnimal = keyof typeof ANIMAL_NAMES | 'dog';

export function shuffle<T>(list: T[], rnd: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1)) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const levelFor = (total: number) => (total < 6 ? 0 : total < 15 ? 1 : total < 30 ? 2 : 3);

// --- Memory ---
export function makeMemory(level: number, rnd: () => number): Thing[] {
  const pairs = 4 + Math.min(level, 2);
  const pool = shuffle<Thing>(['C', 'O', 'J', 'X', 'T', 'H', 'F', 'N', 'G', 'E', 'Q', 'f', 'S', 'A'], rnd).slice(0, pairs);
  return shuffle([...pool, ...pool], rnd);
}

// --- Spuren lesen ---
export interface TrackRound {
  animal: TrackAnimal;
  options: TrackAnimal[];
}
export function makeTracks(level: number, rnd: () => number, rounds = 3): TrackRound[] {
  const all: TrackAnimal[] = ['C', 'O', 'J', 'X', 'dog'];
  const order = shuffle(all, rnd);
  return Array.from({ length: rounds }, (_, k) => {
    const animal = order[k % order.length];
    const others = shuffle(all.filter((a) => a !== animal), rnd).slice(0, level >= 2 ? 3 : 2);
    return { animal, options: shuffle([animal, ...others], rnd) };
  });
}

// --- Zählen und Rechnen ---
export interface CountRound {
  /** Was auf der Wiese steht */
  things: { kind: keyof typeof ANIMAL_NAMES; group: 0 | 1 }[];
  /** Was gezählt wird */
  ask: keyof typeof ANIMAL_NAMES;
  question: string;
  answer: number;
  options: number[];
  /** Beim Rechnen: Gruppe 1 kommt dazu (wird nach einer Pause gezeigt) */
  plus: boolean;
}

const between = (a: number, b: number, rnd: () => number) => a + (Math.floor(rnd() * (b - a + 1)) % (b - a + 1));

export function makeCount(level: number, rnd: () => number, rounds = 3): CountRound[] {
  const kinds = ['C', 'O', 'J', 'X'] as const;
  return Array.from({ length: rounds }, () => {
    const ask = kinds[between(0, 3, rnd)];
    const [one, many] = ANIMAL_NAMES[ask];
    let things: CountRound['things'] = [];
    let answer: number;
    let question: string;
    let plus = false;
    if (level >= 3) {
      // Rechnen: a stehen da, b kommen dazu
      const a = between(2, 7, rnd);
      const b = between(2, 6, rnd);
      answer = a + b;
      plus = true;
      things = [...Array.from({ length: a }, () => ({ kind: ask, group: 0 as const })), ...Array.from({ length: b }, () => ({ kind: ask, group: 1 as const }))];
      question = `${a} ${a === 1 ? one : many} sind auf der Wiese. ${b} kommen dazu. Wie viele sind es jetzt?`;
    } else {
      answer = level === 0 ? between(2, 5, rnd) : level === 1 ? between(3, 8, rnd) : between(4, 10, rnd);
      things = Array.from({ length: answer }, () => ({ kind: ask, group: 0 as const }));
      if (level >= 2) {
        // Andere Tiere mischen sich darunter, die nicht mitzählen
        const other = kinds.filter((k) => k !== ask)[between(0, 2, rnd)];
        things.push(...Array.from({ length: between(2, 5, rnd) }, () => ({ kind: other, group: 0 as const })));
      }
      things = shuffle(things, rnd);
      question = `Wie viele ${many} siehst du?`;
    }
    const near = shuffle([answer - 2, answer - 1, answer + 1, answer + 2].filter((n) => n > 0), rnd).slice(0, 2);
    return { things, ask, question, answer, options: shuffle([answer, ...near], rnd), plus };
  });
}

/** Sterne aus Fehlern: 0 Fehler = 3 Sterne */
export const starsFor = (mistakes: number, easy = 0) => (mistakes <= easy ? 3 : mistakes <= easy + 2 ? 2 : 1);
