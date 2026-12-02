import { shuffle } from './extra';

/**
 * Lesen und Rechnen für die erste Klasse.
 * Jede Art hat sechs Stufen. Wer eine Runde mit mindestens zwei Sternen schafft, sammelt einen Punkt;
 * zwei Punkte heben auf die nächste Stufe. Ganz oben mischen sich die schweren Stufen.
 */
export type SchoolKind = 'lesen' | 'rechnen';
export const SCHOOL_KINDS: SchoolKind[] = ['lesen', 'rechnen'];

export const STAGES: Record<SchoolKind, string[]> = {
  lesen: ['Anfangsbuchstaben', 'Silben klatschen', 'Silben lesen', 'Wort zum Bild', 'Bild zum Wort', 'Sätze lesen'],
  rechnen: ['Mengen bis 10', 'Plus bis 10', 'Minus bis 10', 'Rechnen bis 10', 'Zahlen bis 20', 'Rechnen bis 20'],
};
export const STAGE_COUNT = 6;
/** Wie viele gute Runden es für eine Stufe braucht */
export const WINS_PER_STAGE = 2;

export const stageFor = (wins: number) => Math.min(Math.floor(Math.max(0, wins) / WINS_PER_STAGE), STAGE_COUNT - 1);

/** Was im Spielfeld zu sehen ist */
export type Show =
  | { kind: 'picture'; emoji: string; parts?: (string | null)[] }
  | { kind: 'word'; text: string }
  | { kind: 'sentence'; text: string }
  | { kind: 'dots'; n: number; of: 10 | 20 }
  | { kind: 'pics'; emoji: string; a: number; b: number; op: '+' | '-' }
  | { kind: 'term'; text: string }
  | { kind: 'row'; nums: (number | null)[] };

export interface Option {
  id: string;
  /** Großer Text auf dem Knopf (Buchstabe, Wort, Zahl) */
  label?: string;
  /** Bild auf dem Knopf */
  emoji?: string;
}

export interface SchoolRound {
  /** Was Findus sagt. Beim Lesen nie das gesuchte Wort. */
  say: string;
  show: Show;
  options: Option[];
  answer: string;
  /** Lob nach der richtigen Antwort (darf das Wort vorlesen) */
  praise: string;
  /** Hilfe nach zwei Fehlversuchen */
  hint: string;
}

const between = (a: number, b: number, rnd: () => number) => a + (Math.floor(rnd() * (b - a + 1)) % (b - a + 1));
const pick = <T>(list: readonly T[], rnd: () => number): T => list[Math.floor(rnd() * list.length) % list.length];

// ---------------------------------------------------------------- Lesen

/** Wörter mit Bild, in Silben getrennt. Möglichst lautgetreu, wie in der ersten Klasse. */
export const WORDS: { s: string; e: string }[] = [
  { s: 'Maus', e: '🐭' },
  { s: 'Mond', e: '🌙' },
  { s: 'Hund', e: '🐶' },
  { s: 'Hut', e: '👒' },
  { s: 'Haus', e: '🏠' },
  { s: 'Ball', e: '⚽' },
  { s: 'Baum', e: '🌳' },
  { s: 'Bus', e: '🚌' },
  { s: 'Buch', e: '📖' },
  { s: 'Brot', e: '🍞' },
  { s: 'Kuh', e: '🐮' },
  { s: 'Fisch', e: '🐟' },
  { s: 'Frosch', e: '🐸' },
  { s: 'Pilz', e: '🍄' },
  { s: 'Zug', e: '🚂' },
  { s: 'Uhr', e: '⏰' },
  { s: 'Stern', e: '⭐' },
  { s: 'Herz', e: '❤️' },
  { s: 'Schuh', e: '👟' },
  { s: 'Eis', e: '🍦' },
  { s: 'Ei', e: '🥚' },
  { s: 'Hand', e: '✋' },
  { s: 'Mund', e: '👄' },
  { s: 'Ohr', e: '👂' },
  { s: 'O-ma', e: '👵' },
  { s: 'O-pa', e: '👴' },
  { s: 'Au-to', e: '🚗' },
  { s: 'So-fa', e: '🛋️' },
  { s: 'I-gel', e: '🦔' },
  { s: 'La-ma', e: '🦙' },
  { s: 'Ro-se', e: '🌹' },
  { s: 'Na-se', e: '👃' },
  { s: 'Ho-se', e: '👖' },
  { s: 'Ha-se', e: '🐰' },
  { s: 'Son-ne', e: '☀️' },
  { s: 'Ap-fel', e: '🍎' },
  { s: 'En-te', e: '🦆' },
  { s: 'Ker-ze', e: '🕯️' },
  { s: 'Ti-ger', e: '🐯' },
  { s: 'Ze-bra', e: '🦓' },
  { s: 'Af-fe', e: '🐵' },
  { s: 'Bie-ne', e: '🐝' },
  { s: 'Ka-mel', e: '🐫' },
  { s: 'Eu-le', e: '🦉' },
  { s: 'Kat-ze', e: '🐱' },
  { s: 'Blu-me', e: '🌸' },
  { s: 'Lö-we', e: '🦁' },
  { s: 'Piz-za', e: '🍕' },
  { s: 'Ba-na-ne', e: '🍌' },
  { s: 'To-ma-te', e: '🍅' },
  { s: 'Ra-ke-te', e: '🚀' },
  { s: 'Me-lo-ne', e: '🍉' },
  { s: 'A-na-nas', e: '🍍' },
  { s: 'Ka-rot-te', e: '🥕' },
  { s: 'Gi-raf-fe', e: '🦒' },
  { s: 'E-le-fant', e: '🐘' },
  { s: 'Pin-gu-in', e: '🐧' },
  { s: 'Pa-pa-gei', e: '🦜' },
  { s: 'Kro-ko-dil', e: '🐊' },
  { s: 'Te-le-fon', e: '☎️' },
];

export const wordOf = (w: { s: string }) => w.s.replace(/-/g, '');
export const sylls = (w: { s: string }) => w.s.split('-');

/** Anfangslaut, wenn er ein einzelner Buchstabe ist (nicht Sch, Ei, Au, Eu, St, Sp, Pf) */
export function onset(w: { s: string }): string | null {
  const word = wordOf(w);
  if (/^(Sch|Ei|Au|Eu|St|Sp|Pf|Ch|Qu)/.test(word)) return null;
  return word[0];
}

/** Ablenker: lieber Wörter mit gleichem Anfang, damit wirklich gelesen werden muss */
function lookalikes(w: { s: string; e: string }, n: number, rnd: () => number) {
  const word = wordOf(w);
  const others = WORDS.filter((o) => o !== w);
  const close = shuffle(
    others.filter((o) => wordOf(o)[0] === word[0]),
    rnd,
  );
  const similar = shuffle(
    others.filter((o) => wordOf(o)[0] !== word[0] && Math.abs(wordOf(o).length - word.length) <= 1),
    rnd,
  );
  const rest = shuffle(others, rnd);
  const out: typeof WORDS = [];
  for (const o of [...close, ...similar, ...rest]) if (!out.includes(o) && out.length < n) out.push(o);
  return out;
}

const SENTENCES: [string, boolean][] = [
  ['Findus ist ein Hund.', true],
  ['Findus kann bellen.', true],
  ['Die Kuh kann fliegen.', false],
  ['Ein Fisch kann schwimmen.', true],
  ['Die Sonne ist blau.', false],
  ['Eis ist kalt.', true],
  ['Ein Huhn legt Eier.', true],
  ['Die Maus ist größer als die Kuh.', false],
  ['Im Winter fällt Schnee.', true],
  ['Eine Banane ist gelb.', true],
  ['Der Mond ist ein Tier.', false],
  ['Ein Auto hat vier Räder.', true],
  ['Die Ente kann schwimmen.', true],
  ['Der Igel hat Stacheln.', true],
  ['Ein Schaf sagt Wau.', false],
  ['Die Tomate ist rot.', true],
  ['Ein Hase hat lange Ohren.', true],
  ['In der Nacht scheint die Sonne.', false],
  ['Ein Stein kann laufen.', false],
  ['Die Biene macht Honig.', true],
  ['Ein Fisch hat Federn.', false],
  ['Funki leuchtet.', true],
  ['Die Kuh gibt Milch.', true],
  ['Ein Baum hat Beine.', false],
  ['Das Gras ist grün.', true],
  ['Ein Hund hat drei Ohren.', false],
  ['Der Löwe ist ein Vogel.', false],
  ['Mit dem Mund kann man essen.', true],
];

const letterLabel = (l: string) => `${l}${l.toLowerCase()}`;

function lesenRound(stage: number, rnd: () => number, used: Set<string>): SchoolRound {
  const fresh = <T extends { s: string }>(list: T[]) => {
    const free = list.filter((w) => !used.has(w.s));
    const w = pick(free.length ? free : list, rnd);
    used.add(w.s);
    return w;
  };
  switch (stage) {
    case 0: {
      // Anfangsbuchstaben: Bild sehen, Wort hören, Buchstaben antippen
      const w = fresh(WORDS.filter((x) => onset(x)));
      const first = onset(w)!;
      const letters = [...new Set(WORDS.map(onset).filter((l): l is string => !!l && l !== first))];
      const others = shuffle(letters, rnd).slice(0, 2);
      return {
        say: `${wordOf(w)}. Mit welchem Buchstaben fängt ${wordOf(w)} an?`,
        show: { kind: 'picture', emoji: w.e },
        options: shuffle([first, ...others], rnd).map((l) => ({ id: l, label: letterLabel(l) })),
        answer: first,
        praise: `Richtig! ${wordOf(w)} fängt mit ${first} an.`,
        hint: `Sprich ganz langsam: ${sylls(w).join(' - ')}. Was hörst du ganz am Anfang?`,
      };
    }
    case 1: {
      // Silben klatschen
      const w = fresh(WORDS);
      const n = sylls(w).length;
      return {
        say: `Klatsch mit: ${wordOf(w)}. Wie viele Silben hörst du?`,
        show: { kind: 'picture', emoji: w.e },
        options: [1, 2, 3].map((k) => ({ id: String(k), label: String(k), emoji: '👏'.repeat(k) })),
        answer: String(n),
        praise: `Genau! ${sylls(w).join(' - ')}. Das sind ${n === 1 ? 'eine Silbe' : `${n} Silben`}.`,
        hint: `Hör genau hin: ${sylls(w).join(' - ')}.`,
      };
    }
    case 2: {
      // Silben lesen: welche Silbe fehlt?
      const w = fresh(WORDS.filter((x) => sylls(x).length >= 2));
      const parts = sylls(w);
      const gap = between(0, parts.length - 1, rnd);
      const right = parts[gap];
      const pool = [...new Set(WORDS.flatMap(sylls))].filter((p) => p.toLowerCase() !== right.toLowerCase() && (gap === 0) === /^[A-ZÄÖÜ]/.test(p));
      const others = shuffle(pool, rnd).slice(0, 2);
      return {
        say: `${wordOf(w)}. Welche Silbe fehlt?`,
        show: { kind: 'picture', emoji: w.e, parts: parts.map((p, i) => (i === gap ? null : p)) },
        options: shuffle([right, ...others], rnd).map((p) => ({ id: p, label: p })),
        answer: right,
        praise: `Super! ${parts.join(' - ')}.`,
        hint: `Sprich langsam: ${parts.join(' - ')}.`,
      };
    }
    case 3: {
      // Wort zum Bild: drei ähnliche Wörter, eins passt
      const w = fresh(WORDS);
      const others = lookalikes(w, 2, rnd);
      return {
        say: 'Welches Wort passt zum Bild? Lies genau!',
        show: { kind: 'picture', emoji: w.e },
        options: shuffle([w, ...others], rnd).map((o) => ({ id: o.s, label: wordOf(o) })),
        answer: w.s,
        praise: `Richtig gelesen: ${wordOf(w)}!`,
        hint: `Das Bild zeigt ${wordOf(w)}. Lies jedes Wort Buchstabe für Buchstabe.`,
      };
    }
    case 4: {
      // Bild zum Wort: lesen, ohne dass Findus vorliest
      const w = fresh(WORDS);
      const others = lookalikes(w, 2, rnd);
      return {
        say: 'Lies das Wort. Welches Bild passt dazu?',
        show: { kind: 'word', text: wordOf(w) },
        options: shuffle([w, ...others], rnd).map((o) => ({ id: o.s, emoji: o.e })),
        answer: w.s,
        praise: `Ja, das ist ${wordOf(w)}!`,
        hint: `Lies langsam, Silbe für Silbe. Das Wort fängt mit ${wordOf(w)[0]} an.`,
      };
    }
    default: {
      // Sätze lesen: stimmt das?
      const free = SENTENCES.filter(([t]) => !used.has(t));
      const [text, yes] = pick(free.length ? free : SENTENCES, rnd);
      used.add(text);
      return {
        say: 'Lies den Satz. Stimmt das?',
        show: { kind: 'sentence', text },
        options: [
          { id: 'ja', label: 'Ja', emoji: '👍' },
          { id: 'nein', label: 'Nein', emoji: '👎' },
        ],
        answer: yes ? 'ja' : 'nein',
        praise: yes ? `Stimmt! ${text}` : `Genau, das stimmt nicht! ${text.replace(/\.$/, '')}? Nein!`,
        hint: 'Lies nochmal langsam, Wort für Wort. Was steht da?',
      };
    }
  }
}

// ---------------------------------------------------------------- Rechnen

const FRUIT = ['🍎', '🍓', '🥕', '🦴', '🌸', '🐣', '⭐', '🍄'];

/** Antwort plus zwei oder drei Ablenker in der Nähe, alle verschieden und zwischen 0 und 20 */
export function numberOptions(answer: number, count: number, rnd: () => number, max = 20, min = 0): Option[] {
  const ok = (n: number) => n >= min && n <= max;
  const near = shuffle([answer - 1, answer + 1, answer - 2, answer + 2], rnd).filter(ok);
  const extra = shuffle([answer - 3, answer + 3, answer + 10, answer - 10, answer + 4, answer - 4], rnd).filter(ok);
  const nums = [...new Set([...near, ...extra])].slice(0, count - 1);
  return shuffle([answer, ...nums], rnd).map((n) => ({ id: String(n), label: String(n) }));
}

function plusMinus(max: number, crossTen: boolean, rnd: () => number) {
  const plus = rnd() < 0.5;
  if (max <= 10) {
    if (plus) {
      const a = between(1, 8, rnd);
      const b = between(1, 10 - a, rnd);
      return { a, b, op: '+' as const, r: a + b };
    }
    const a = between(3, 10, rnd);
    const b = between(1, a - 1, rnd);
    return { a, b, op: '-' as const, r: a - b };
  }
  if (crossTen) {
    // Mit Zehnerübergang: 8 + 5, 13 - 6
    if (plus) {
      const a = between(5, 9, rnd);
      const b = between(11 - a, 9, rnd);
      return { a, b, op: '+' as const, r: a + b };
    }
    const a = between(11, 18, rnd);
    const b = between(a - 9, 9, rnd);
    return { a, b, op: '-' as const, r: a - b };
  }
  // Bis 20 ohne Übergang: 13 + 4, 17 - 5
  const ones = between(1, 7, rnd);
  if (plus) {
    const b = between(1, 9 - ones, rnd);
    return { a: 10 + ones, b, op: '+' as const, r: 10 + ones + b };
  }
  const b = between(1, ones, rnd);
  return { a: 10 + ones, b, op: '-' as const, r: 10 + ones - b };
}

const opWord = (op: '+' | '-') => (op === '+' ? 'plus' : 'minus');

function rechnenRound(stage: number, rnd: () => number, used: Set<string>): SchoolRound {
  const opts = stage >= 3 ? 4 : 3;
  // Nicht zweimal dieselbe Aufgabe in einem Spiel
  for (let tries = 0; ; tries++) {
    const r = rechnenTry(stage, rnd, opts);
    const key = r.say + JSON.stringify(r.show);
    if (!used.has(key) || tries > 20) {
      used.add(key);
      return r;
    }
  }
}

function rechnenTry(stage: number, rnd: () => number, opts: number): SchoolRound {
  switch (stage) {
    case 0: {
      const n = between(1, 10, rnd);
      return {
        say: 'Wie viele Punkte siehst du?',
        show: { kind: 'dots', n, of: 10 },
        options: numberOptions(n, opts, rnd, 10, 1),
        answer: String(n),
        praise: `Genau, ${n}!`,
        hint: 'Eine volle Reihe sind fünf Punkte. Zähl dann weiter.',
      };
    }
    case 1:
    case 2: {
      const op = stage === 1 ? '+' : '-';
      let t = plusMinus(10, false, rnd);
      while (t.op !== op) t = plusMinus(10, false, rnd);
      const e = pick(FRUIT, rnd);
      return {
        say: op === '+' ? `${t.a} und ${t.b} dazu. Wie viele sind es zusammen?` : `${t.a} ${t.a === 1 ? 'ist' : 'sind'} da, ${t.b} ${t.b === 1 ? 'geht' : 'gehen'} weg. Wie viele bleiben übrig?`,
        show: { kind: 'pics', emoji: e, a: t.a, b: t.b, op },
        options: numberOptions(t.r, opts, rnd, 10),
        answer: String(t.r),
        praise: `Richtig! ${t.a} ${opWord(op)} ${t.b} ist ${t.r}.`,
        hint: op === '+' ? 'Zähl alle Bilder zusammen.' : 'Zähl nur die Bilder, die nicht durchgestrichen sind.',
      };
    }
    case 3: {
      // Rechnen bis 10 nur mit Zahlen, manchmal Ergänzen
      if (rnd() < 0.3) {
        const a = between(1, 9, rnd);
        return {
          say: `${a} plus wie viel ist 10?`,
          show: { kind: 'term', text: `${a} + ? = 10` },
          options: numberOptions(10 - a, opts, rnd, 10),
          answer: String(10 - a),
          praise: `Super! ${a} und ${10 - a} sind zusammen 10.`,
          hint: 'Nimm deine zehn Finger zu Hilfe.',
        };
      }
      const t = plusMinus(10, false, rnd);
      return {
        say: `Wie viel ist ${t.a} ${opWord(t.op)} ${t.b}?`,
        show: { kind: 'term', text: `${t.a} ${t.op === '-' ? '−' : '+'} ${t.b} = ?` },
        options: numberOptions(t.r, opts, rnd, 10),
        answer: String(t.r),
        praise: `Richtig, ${t.r}!`,
        hint: 'Nimm deine Finger zu Hilfe.',
      };
    }
    case 4: {
      // Zahlen bis 20: Nachbarzahlen, Mengen im Zwanzigerfeld, Rechnen ohne Übergang
      const what = between(0, 2, rnd);
      if (what === 0) {
        const n = between(1, 19, rnd);
        const after = rnd() < 0.6;
        const r = after ? n + 1 : n - 1;
        return {
          say: after ? `Welche Zahl kommt nach ${n}?` : `Welche Zahl kommt vor ${n}?`,
          show: { kind: 'row', nums: after ? [n - 1, n, null] : [null, n, n + 1] },
          options: numberOptions(r, opts, rnd),
          answer: String(r),
          praise: `Genau, ${r}!`,
          hint: `Zähl laut: ${Math.max(0, n - 2)}, ${Math.max(0, n - 1)}, ${n} …`,
        };
      }
      if (what === 1) {
        const n = between(11, 20, rnd);
        return {
          say: 'Wie viele Punkte siehst du?',
          show: { kind: 'dots', n, of: 20 },
          options: numberOptions(n, opts, rnd),
          answer: String(n),
          praise: `Genau, ${n}! Zehn und ${n - 10}.`,
          hint: 'Die obere Reihe sind schon zehn. Zähl unten weiter: elf, zwölf …',
        };
      }
      const t = plusMinus(20, false, rnd);
      return {
        say: `Wie viel ist ${t.a} ${opWord(t.op)} ${t.b}?`,
        show: { kind: 'term', text: `${t.a} ${t.op === '-' ? '−' : '+'} ${t.b} = ?` },
        options: numberOptions(t.r, opts, rnd),
        answer: String(t.r),
        praise: `Richtig, ${t.r}!`,
        hint: `Schau nur auf die Einer: ${t.a - 10} ${opWord(t.op)} ${t.b}.`,
      };
    }
    default: {
      const t = plusMinus(20, true, rnd);
      const toTen = t.op === '+' ? 10 - t.a : t.a - 10;
      return {
        say: `Wie viel ist ${t.a} ${opWord(t.op)} ${t.b}?`,
        show: { kind: 'term', text: `${t.a} ${t.op === '-' ? '−' : '+'} ${t.b} = ?` },
        options: numberOptions(t.r, opts, rnd),
        answer: String(t.r),
        praise: `Klasse, ${t.r}!`,
        hint: `Rechne erst bis zur 10: ${t.a} ${opWord(t.op)} ${toTen} ist 10. Dann noch ${t.b - toTen}.`,
      };
    }
  }
}

/** Ein Spiel: `rounds` Aufgaben auf der Stufe. Ganz oben mischen sich die oberen drei Stufen. */
export function makeSchool(kind: SchoolKind, wins: number, rnd: () => number, rounds = 4): { stage: number; rounds: SchoolRound[] } {
  const stage = stageFor(wins);
  const top = wins >= STAGE_COUNT * WINS_PER_STAGE;
  const used = new Set<string>();
  const list = Array.from({ length: rounds }, () => {
    const s = top ? between(STAGE_COUNT - 3, STAGE_COUNT - 1, rnd) : stage;
    return kind === 'lesen' ? lesenRound(s, rnd, used) : rechnenRound(s, rnd, used);
  });
  return { stage, rounds: list };
}
