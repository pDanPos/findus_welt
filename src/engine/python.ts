import { isLoop, type Block, type Command, type Loop, type PyLine, type Ref } from './types';

/**
 * Code-Rätsel: Python mit deutschen Befehlsnamen (wie in Funkis Schreibstube).
 * Jede Wortkarte wird eine Zeile, eingerückte Zeilen unter `for` werden wiederholt.
 */

export type Tone = 'move' | 'light' | 'loop' | 'num' | 'plain';
export interface Part {
  text: string;
  tone: Tone;
}

export const PY_NAME: Record<Command, string> = { right: 'rechts', left: 'links', up: 'hoch', down: 'runter', light: 'graben' };

export type PyError = { line: number; kind: 'indent' | 'emptyFor' | 'forInFor' };
export interface Parsed {
  program: Block[];
  /** Zeile zu einem Planteil (zum Mitleuchten) */
  lineOf: (ref: Ref) => number;
  error?: PyError;
}

/** Was Findus zu einem Fehler im Code sagt */
export const PY_ERROR_SAY: Record<PyError['kind'], string> = {
  indent: 'Diese Zeile ist eingerückt, aber darüber steht kein for. Rücke sie mit dem kleinen Pfeil nach links.',
  emptyFor: 'Unter diesem for steht nichts Eingerücktes. Was soll ich denn wiederholen?',
  forInFor: 'Ein for in einem for kann ich noch nicht. Rücke die Zeile nach links.',
};

/**
 * Liest die Zeilen wie Python: Eingerückte Zeilen direkt unter einem for gehören zur Schleife.
 */
export function parsePy(lines: PyLine[]): Parsed {
  const program: Block[] = [];
  const where = new Map<string, number>();
  let loop: { i: number; header: number } | null = null;
  const key = (r: Ref) => `${r.i}/${r.j ?? ''}`;
  const lineOf = (r: Ref) => where.get(key({ i: r.i, j: r.j })) ?? -1;

  for (let n = 0; n < lines.length; n++) {
    const l = lines[n];
    if (l.indent > 0) {
      if (!loop) return { program, lineOf, error: { line: n, kind: 'indent' } };
      if (l.cmd === 'for') return { program, lineOf, error: { line: n, kind: 'forInFor' } };
      const b = program[loop.i] as Loop;
      where.set(key({ i: loop.i, j: b.body.length }), n);
      b.body.push(l.cmd);
      continue;
    }
    if (loop && (program[loop.i] as Loop).body.length === 0) return { program, lineOf, error: { line: loop.header, kind: 'emptyFor' } };
    loop = null;
    where.set(key({ i: program.length }), n);
    if (l.cmd === 'for') {
      loop = { i: program.length, header: n };
      program.push({ repeat: l.repeat ?? 2, body: [] });
    } else {
      program.push(l.cmd);
    }
  }
  if (loop && (program[loop.i] as Loop).body.length === 0) return { program, lineOf, error: { line: loop.header, kind: 'emptyFor' } };
  return { program, lineOf };
}

/** Eine Zeile als farbige Python-Zeile */
export function pyLineParts(l: PyLine): Part[] {
  if (l.cmd === 'for') {
    return [
      { text: 'for', tone: 'loop' },
      { text: ' i ', tone: 'plain' },
      { text: 'in', tone: 'loop' },
      { text: ' range(', tone: 'plain' },
      { text: String(l.repeat ?? 2), tone: 'num' },
      { text: '):', tone: 'plain' },
    ];
  }
  return [
    { text: PY_NAME[l.cmd], tone: l.cmd === 'light' ? 'light' : 'move' },
    { text: '()', tone: 'plain' },
  ];
}

/** Zeilen als Text (für Tests) */
export function pyText(lines: PyLine[]): string {
  return lines.map((l) => '    '.repeat(l.indent) + pyLineParts(l).map((p) => p.text).join('')).join('\n');
}

/** Plan als Python-Zeilen (z.B. um eine Musterlösung zu zeigen) */
export function toLines(program: Block[]): PyLine[] {
  return program.flatMap((b): PyLine[] => {
    if (!isLoop(b)) return b === 'magic' ? [] : [{ cmd: b, indent: 0 }];
    return [{ cmd: 'for', indent: 0, repeat: b.repeat }, ...b.body.filter((s): s is Command => s !== 'magic').map((s) => ({ cmd: s, indent: 1 }))];
  });
}
