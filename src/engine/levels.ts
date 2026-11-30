import type { LevelDef, PyLine, Tier } from './types';

// Die Rätsel stammen aus „Funki und die Welt der Lichter“ (Welten 1 bis 4 und 6).
// Statt Laternen gräbt Findus Knochen aus. Danach kommen neue Profi-Level, die schwerer sind als Welt 6.


/** Funki-Welt 1 „Blumenwiese“ – Reihenfolge. */
export const WIESE: LevelDef[] = [
  {
    id: 'wiese-1',
    map: [
      'F...', //
      'SL..',
      '..F.',
    ],
    palette: ['right', 'light'],
    slots: 3,
    intro: 'Hallo, ich bin Findus! Hier ist ein Knochen vergraben. Tippe zuerst auf den Pfeil und dann auf die Pfote zum Graben. Dann drück auf den grünen Knopf!',
  },
  {
    id: 'wiese-2',
    map: [
      'F....', //
      '...L.',
      'S..F.',
    ],
    palette: ['right', 'up', 'light'],
    slots: 6,
    intro: 'Der Knochen ist weiter weg. Wie oft muss ich nach rechts laufen, und wann nach oben?',
  },
  {
    id: 'wiese-3',
    map: [
      'T..L', //
      'S.T.',
      'F...',
    ],
    palette: ['right', 'up', 'down', 'light'],
    slots: 6,
    intro: 'Achtung, Bäume! Durch Bäume kann ich nicht laufen. Finde einen Weg drumherum.',
  },
  {
    id: 'wiese-4',
    map: [
      'L.L..', //
      '..T.F',
      'S....',
    ],
    palette: ['up', 'down', 'left', 'right', 'light'],
    slots: 7,
    intro: 'Zwei Knochen! Grab beide aus. Denk an die Pfote bei jedem Knochen.',
  },
  {
    id: 'wiese-5',
    map: [
      'F....F', //
      '.T..L.',
      'S...R.',
    ],
    palette: ['up', 'down', 'left', 'right', 'light'],
    slots: 7,
    prefilled: ['right', 'up', 'right', 'right', 'right', 'light'],
    intro: 'Oh nein, in meinem Plan ist ein Fehler! Drück erst auf Start und schau, wo es schiefgeht. Tippe dann auf eine Karte im Plan und danach auf einen neuen Pfeil, um sie auszutauschen.',
  },
];

/** Funki-Welt 2 „Glühwald“ – Schleifen mit der Wiederhole-Karte. */
export const WALD: LevelDef[] = [
  {
    id: 'wald-1',
    map: [
      'T.T.T.T', //
      'SLLL...',
      'T.T.T.T',
    ],
    palette: ['right', 'light', 'loop'],
    slots: 3,
    solution: [{ repeat: 3, body: ['right', 'light'] }],
    intro: 'Willkommen im Wald! Der Plan ist hier ganz kurz. Nimm die orange Wiederhole-Karte und lege Pfeil und Pfote hinein. Die Zahl sagt, wie oft. Tippe auf die Zahl, um sie zu ändern.',
  },
  {
    id: 'wald-2',
    map: [
      'T.T.T.T', //
      'SLLLLL.',
      'T.T.T.T',
    ],
    palette: ['right', 'light', 'loop'],
    slots: 3,
    solution: [{ repeat: 5, body: ['right', 'light'] }],
    intro: 'Noch mehr Knochen! Wie oft muss die Wiederhole-Karte wiederholen?',
  },
  {
    id: 'wald-3',
    map: [
      '.T.T.T.', //
      'S.L.L.L',
      '.T.T.T.',
    ],
    palette: ['right', 'light', 'loop'],
    slots: 4,
    solution: [{ repeat: 3, body: ['right', 'right', 'light'] }],
    intro: 'Hier liegen die Knochen weiter auseinander. Was muss in die Wiederhole-Karte?',
  },
  {
    id: 'wald-4',
    map: [
      'T..L', //
      '..L.',
      '.L..',
      'S..T',
    ],
    palette: ['up', 'right', 'light', 'loop'],
    slots: 4,
    solution: [{ repeat: 3, body: ['right', 'up', 'light'] }],
    intro: 'Eine Treppe aus Knochen! Rechts, hoch, graben, und das immer wieder.',
  },
  {
    id: 'wald-5',
    map: [
      '.LLLL.', //
      '.T..T.',
      'S.T.T.',
    ],
    palette: ['up', 'right', 'light', 'loop'],
    slots: 5,
    solution: ['up', 'up', { repeat: 4, body: ['right', 'light'] }],
    intro: 'Zuerst muss ich nach oben laufen. Danach kommt die Wiederhole-Karte.',
  },
  {
    id: 'wald-6',
    map: [
      'T.T.T.T', //
      'SLLLL..',
      'T.T.T.T',
    ],
    palette: ['right', 'light', 'loop'],
    slots: 3,
    prefilled: [{ repeat: 2, body: ['right', 'light'] }],
    solution: [{ repeat: 4, body: ['right', 'light'] }],
    intro: 'Hm, mein Plan hört zu früh auf! Drück auf Start und schau genau hin. Was musst du an der Wiederhole-Karte ändern?',
  },
];

/** Funki-Welt 3 „Kristallhöhle“ – eigene Befehle mit der Zauberkiste. */
export const HOEHLE: LevelDef[] = [
  {
    id: 'hoehle-1',
    map: [
      'R.R.R.R', //
      'S.L.L.L',
      'R.R.R.R',
    ],
    palette: ['right', 'light', 'magic'],
    slots: 3,
    solution: ['magic', 'magic', 'magic'],
    solutionMagic: ['right', 'right', 'light'],
    intro: 'In der Höhle gibt es eine Zauberkiste. Tippe auf die Kiste und lege Karten hinein. Jede lila Zauberkarte im Plan macht dann alles, was in der Kiste liegt.',
  },
  {
    id: 'hoehle-2',
    map: [
      'R..L', //
      '..L.',
      '.L..',
      'S..R',
    ],
    palette: ['up', 'right', 'light', 'magic'],
    slots: 3,
    solution: ['magic', 'magic', 'magic'],
    solutionMagic: ['right', 'up', 'light'],
    intro: 'Eine Steintreppe! Was muss in die Zauberkiste, damit ich eine Stufe hochkomme?',
  },
  {
    id: 'hoehle-3',
    map: [
      'SLL.', //
      '....',
      '.LL.',
    ],
    palette: ['down', 'left', 'right', 'light', 'magic'],
    slots: 6,
    solution: ['magic', 'down', 'down', 'left', 'left', 'magic'],
    solutionMagic: ['right', 'light', 'right', 'light'],
    intro: 'Oben zwei Knochen und unten zwei Knochen. Die Zauberkiste hilft dir zweimal!',
  },
  {
    id: 'hoehle-4',
    map: [
      '.LLLL', //
      'S....',
    ],
    palette: ['up', 'down', 'right', 'light', 'loop', 'magic'],
    slots: 2,
    solution: [{ repeat: 4, body: ['magic'] }],
    solutionMagic: ['right', 'up', 'light', 'down'],
    intro: 'Jetzt wird gezaubert und wiederholt! Lege die Zauberkarte in die Wiederhole-Karte.',
  },
  {
    id: 'hoehle-5',
    map: [
      'R.R.R.R', //
      'S.L.L.L',
      'R.R.R.R',
    ],
    palette: ['right', 'light', 'magic'],
    slots: 3,
    prefilled: ['magic', 'magic', 'magic'],
    prefilledMagic: ['right', 'light'],
    solution: ['magic', 'magic', 'magic'],
    solutionMagic: ['right', 'right', 'light'],
    intro: 'Oh nein, in meiner Zauberkiste ist ein Fehler! Drück auf Start und schau, wo es schiefgeht. Dann repariere die Kiste.',
  },
];

/** Funki-Welt 4 „Seerosenfluss“: Findus läuft von allein, die Kinder legen Wenn-dann-Regeln */
export const FLUSS: LevelDef[] = [
  {
    id: 'fluss-1',
    map: [
      '...L', //
      '....',
      'S..r',
    ],
    mode: 'rules',
    heading: 'right',
    palette: ['up', 'down'],
    slots: 1,
    rules: [{ when: 'r', then: null }],
    solutionRules: [{ when: 'r', then: 'up' }],
    intro: 'Über den Bach laufe ich von allein geradeaus. Wenn ich auf dem roten Trittstein bin, soll ich nach oben laufen. Lege den richtigen Pfeil neben den roten Stein und drück auf Start.',
  },
  {
    id: 'fluss-2',
    map: [
      '..b.L', //
      '.....',
      'S.r..',
    ],
    mode: 'rules',
    heading: 'right',
    palette: ['up', 'down', 'right'],
    slots: 2,
    rules: [
      { when: 'r', then: null },
      { when: 'b', then: null },
    ],
    solutionRules: [
      { when: 'r', then: 'up' },
      { when: 'b', then: 'right' },
    ],
    intro: 'Zwei Trittsteine, zwei Regeln. Wohin soll ich bei Rot laufen, und wohin bei Blau?',
  },
  {
    id: 'fluss-3',
    map: [
      '...bL', //
      '..br.',
      '.br..',
      'Sr...',
    ],
    mode: 'rules',
    heading: 'right',
    palette: ['up', 'down', 'right'],
    slots: 2,
    rules: [
      { when: 'r', then: null },
      { when: 'b', then: null },
    ],
    solutionRules: [
      { when: 'r', then: 'up' },
      { when: 'b', then: 'right' },
    ],
    intro: 'Eine Treppe aus Trittsteinen! Zwei Regeln reichen für die ganze Treppe, denn jede Regel gilt immer wieder.',
  },
  {
    id: 'fluss-4',
    map: [
      'SbLy', //
      '....',
      '.L.r',
    ],
    mode: 'rules',
    heading: 'right',
    palette: ['down', 'left', 'right'],
    slots: 2,
    rules: [
      { when: null, then: null },
      { when: null, then: null },
    ],
    solutionRules: [
      { when: 'y', then: 'down' },
      { when: 'r', then: 'left' },
    ],
    intro: 'Jetzt suchst du auch die Farbe aus. Tippe auf den leeren Stein, bis die richtige Farbe kommt. Nicht jeder Stein braucht eine Regel!',
  },
  {
    id: 'fluss-5',
    map: [
      '..y.b', //
      '....L',
      '..L..',
      'S...r',
    ],
    mode: 'rules',
    heading: 'right',
    palette: ['up', 'down', 'left', 'right'],
    slots: 3,
    rules: [
      { when: 'r', then: 'up' },
      { when: 'b', then: 'left' },
      { when: 'y', then: 'up' },
    ],
    solutionRules: [
      { when: 'r', then: 'up' },
      { when: 'b', then: 'left' },
      { when: 'y', then: 'down' },
    ],
    intro: 'Oh nein, eine Regel hat einen Fehler! Drück auf Start und schau, wo es schiefgeht. Dann tausche den Pfeil aus.',
  },
];

/** Funki-Welt 6 „Schreibstube“: echter Python-Code aus Wortkarten */
export const SCHREIB: LevelDef[] = [
  {
    id: 'schreib-1',
    map: [
      'S.L.', //
      '....',
    ],
    mode: 'code',
    palette: ['right', 'light'],
    slots: 3,
    solutionCode: [
      { cmd: 'right', indent: 0 },
      { cmd: 'right', indent: 0 },
      { cmd: 'light', indent: 0 },
    ],
    solution: ['right', 'right', 'light'],
    intro: 'Jetzt schreibst du echten Code, in der Sprache Python! Jede Wortkarte wird eine Zeile. Bring mich zum Knochen!',
  },
  {
    id: 'schreib-2',
    map: [
      '..L', //
      '...',
      'ST.',
    ],
    mode: 'code',
    palette: ['up', 'right', 'light'],
    slots: 5,
    solutionCode: [
      { cmd: 'up', indent: 0 },
      { cmd: 'up', indent: 0 },
      { cmd: 'right', indent: 0 },
      { cmd: 'right', indent: 0 },
      { cmd: 'light', indent: 0 },
    ],
    solution: ['up', 'up', 'right', 'right', 'light'],
    intro: 'Der Computer liest den Code von oben nach unten, Zeile für Zeile. Welche Zeile kommt zuerst?',
  },
  {
    id: 'schreib-3',
    map: [
      'S.T.', //
      '.L.L',
    ],
    mode: 'code',
    palette: ['up', 'down', 'right', 'light'],
    slots: 6,
    prefilledCode: [
      { cmd: 'down', indent: 0 },
      { cmd: 'right', indent: 0 },
      { cmd: 'light', indent: 0 },
      { cmd: 'right', indent: 0 },
      { cmd: 'up', indent: 0 },
      { cmd: 'light', indent: 0 },
    ],
    solutionCode: [
      { cmd: 'down', indent: 0 },
      { cmd: 'right', indent: 0 },
      { cmd: 'light', indent: 0 },
      { cmd: 'right', indent: 0 },
      { cmd: 'right', indent: 0 },
      { cmd: 'light', indent: 0 },
    ],
    solution: ['down', 'right', 'light', 'right', 'right', 'light'],
    intro: 'In meinem Code ist ein Fehler! Drück auf Start und schau, welche Zeile rot wird. Dann tippe auf die Zeile und tausche sie aus.',
  },
  {
    id: 'schreib-4',
    map: [
      'SLLLL', //
      '.....',
    ],
    mode: 'code',
    palette: ['right', 'light', 'loop'],
    slots: 3,
    solutionCode: [
      { cmd: 'for', indent: 0, repeat: 4 },
      { cmd: 'right', indent: 1 },
      { cmd: 'light', indent: 1 },
    ],
    solution: [{ repeat: 4, body: ['right', 'light'] }],
    intro: 'Jetzt kommt das Zauberwort for. Alles, was unter for eingerückt steht, wird wiederholt. Tippe auf die Zahl, um zu sagen, wie oft.',
  },
  {
    id: 'schreib-5',
    map: [
      '....L', //
      'SLLL.',
    ],
    mode: 'code',
    palette: ['up', 'right', 'light', 'loop'],
    slots: 6,
    solutionCode: [
      { cmd: 'for', indent: 0, repeat: 3 },
      { cmd: 'right', indent: 1 },
      { cmd: 'light', indent: 1 },
      { cmd: 'right', indent: 0 },
      { cmd: 'up', indent: 0 },
      { cmd: 'light', indent: 0 },
    ],
    solution: [{ repeat: 3, body: ['right', 'light'] }, 'right', 'up', 'light'],
    intro: 'Nach der Schleife geht es weiter! Eine Zeile, die nicht mehr wiederholt werden soll, rückst du mit dem kleinen Pfeil davor wieder nach links.',
  },
  {
    id: 'schreib-6',
    map: [
      'SLLL', //
      '....',
    ],
    mode: 'code',
    palette: ['right', 'light', 'loop'],
    slots: 3,
    prefilledCode: [
      { cmd: 'for', indent: 0, repeat: 3 },
      { cmd: 'right', indent: 1 },
      { cmd: 'light', indent: 0 },
    ],
    solutionCode: [
      { cmd: 'for', indent: 0, repeat: 3 },
      { cmd: 'right', indent: 1 },
      { cmd: 'light', indent: 1 },
    ],
    solution: [{ repeat: 3, body: ['right', 'light'] }],
    intro: 'Hier finde ich nur einen Knochen. Drück auf Start und schau genau hin: Welche Zeile muss eingerückt werden?',
  },
];

/** Kurzschreibweise für Code-Zeilen: 'r' rechts, 'l' links, 'u' hoch, 'd' runter, 'g' graben, Zahl = for; '>' davor = eingerückt */
function code(...rows: string[]): PyLine[] {
  const cmd = { r: 'right', l: 'left', u: 'up', d: 'down', g: 'light' } as const;
  return rows.map((t) => {
    const indent = t.startsWith('>') ? 1 : 0;
    const c = t.replace('>', '');
    if (/^\d$/.test(c)) return { cmd: 'for', indent, repeat: Number(c) };
    return { cmd: cmd[c as keyof typeof cmd], indent };
  });
}

/** Profi-Level: schwerer als Funkis Schreibstube (längere Schleifen, mehrere Schleifen, zwei Fehler) */
export const PROFI: LevelDef[] = [
  {
    id: 'profi-1',
    map: [
      '....L', //
      '...L.',
      '..L..',
      '.L...',
      'S....',
    ],
    mode: 'code',
    palette: ['up', 'down', 'right', 'light', 'loop'],
    slots: 4,
    solutionCode: code('4', '>r', '>u', '>g'),
    intro: 'Eine lange Treppe aus Knochen, aber nur vier Zeilen! Was muss unter das for?',
  },
  {
    id: 'profi-2',
    map: [
      'SLLL.', //
      '....L',
      '....L',
      'F...L',
    ],
    mode: 'code',
    palette: ['down', 'right', 'light', 'loop'],
    slots: 7,
    solutionCode: code('3', '>r', '>g', 'r', '3', '>d', '>g'),
    intro: 'Erst nach rechts, dann nach unten. Dafür brauchst du zwei Schleifen!',
  },
  {
    id: 'profi-3',
    map: [
      '.L.L.L.', //
      'S......',
      'F.T.F.T',
    ],
    mode: 'code',
    palette: ['up', 'down', 'right', 'light', 'loop'],
    slots: 6,
    solutionCode: code('3', '>u', '>r', '>g', '>d', '>r'),
    intro: 'Hoch, rechts, graben, runter, rechts. Und das dreimal! Diesmal stehen fünf Zeilen unter dem for.',
  },
  {
    id: 'profi-4',
    map: [
      'SLLLL', //
      '.LLLL',
    ],
    mode: 'code',
    palette: ['down', 'left', 'right', 'light', 'loop'],
    slots: 8,
    prefilledCode: code('4', '>r', '>g', 'd', 'g', '2', '>l', 'g'),
    solutionCode: code('4', '>r', '>g', 'd', 'g', '3', '>l', '>g'),
    intro: 'In meinem Code stecken zwei Fehler! Drück auf Start und schau genau hin. Stimmt die Zahl, und ist alles richtig eingerückt?',
  },
  {
    id: 'profi-5',
    map: [
      '...L...', //
      '..L.L..',
      '.L...L.',
      'S.....L',
    ],
    mode: 'code',
    palette: ['up', 'down', 'right', 'light', 'loop'],
    slots: 8,
    solutionCode: code('3', '>r', '>u', '>g', '3', '>r', '>d', '>g'),
    intro: 'Ein Knochenberg! Hinauf und wieder hinunter. Zwei Schleifen, acht Zeilen.',
  },
  {
    id: 'profi-6',
    map: [
      'S.TL.TL.TL', //
      '..........',
    ],
    mode: 'code',
    palette: ['up', 'down', 'right', 'light', 'loop'],
    slots: 7,
    solutionCode: code('3', '>r', '>d', '>r', '>r', '>u', '>g'),
    intro: 'Vor jedem Knochen steht ein Baum. Finde den Weg um einen Baum herum, und lass ihn dann wiederholen.',
  },
  {
    id: 'profi-7',
    map: [
      'SLLL.', //
      '.TTTL',
      '.TTTL',
      '.LLLL',
    ],
    mode: 'code',
    palette: ['up', 'down', 'left', 'right', 'light', 'loop'],
    slots: 10,
    solutionCode: code('3', '>r', '>g', 'r', '3', '>d', '>g', '3', '>l', '>g'),
    intro: 'Das große Finale: einmal rund um die Bäume! Drei Schleifen, zehn Zeilen. Du schaffst das!',
  },
];

/**
 * Die Stufen der Mini-Games, von leicht nach schwer. Jedes „?“ in der Welt öffnet das nächste
 * ungelöste Rätsel. Die letzten Stufen sind Funkis Welt 6 und die Profi-Level.
 */
export const TIERS: Tier[] = [
  { id: 'wiese', name: 'Blumenwiese', funki: 'Funki-Welt 1', color: '#4f9a63', levels: WIESE },
  { id: 'wald', name: 'Wald', funki: 'Funki-Welt 2', color: '#2f7a5a', levels: WALD },
  { id: 'hoehle', name: 'Höhle', funki: 'Funki-Welt 3', color: '#6a6fb8', levels: HOEHLE },
  { id: 'fluss', name: 'Bach', funki: 'Funki-Welt 4', color: '#2f8fb0', levels: FLUSS },
  { id: 'schreib', name: 'Schreibstube', funki: 'Funki-Welt 6', color: '#b0703a', levels: SCHREIB },
  { id: 'profi', name: 'Profi', funki: 'schwerer als Welt 6', color: '#c0392b', levels: PROFI },
];

export const ALL_LEVELS: LevelDef[] = TIERS.flatMap((t) => t.levels);

/** Wenn alles gelöst ist, kommen Rätsel aus diesen Stufen immer wieder (mindestens Welt-6-Niveau) */
export const ENDLESS: LevelDef[] = [...SCHREIB, ...PROFI];

export const tierOf = (id: string): Tier | undefined => TIERS.find((t) => t.levels.some((l) => l.id === id));
