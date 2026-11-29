/*
 * Rätsel-Spiellogik, übernommen aus „Funki und die Welt der Lichter“ (learn_coding).
 * In Findus Welt gräbt Findus Knochen aus, statt Laternen anzuzünden. Intern heißt der
 * Befehl weiterhin 'light' und das Knochen-Feld 'L', damit die Funki-Level unverändert passen.
 */
export type Dir = 'up' | 'down' | 'left' | 'right';
export type Command = Dir | 'light';

/** Eine Karte, die im Plan oder in einer Wiederhole-Karte liegen kann ('magic' = Zauberkarte) */
export type Step = Command | 'magic';

/** Wiederhole-Karte: führt ihren Inhalt mehrmals aus */
export interface Loop {
  repeat: number;
  body: Step[];
}
/** Ein Teil des Plans: eine einfache Karte, eine Zauberkarte oder eine Wiederhole-Karte */
export type Block = Step | Loop;
/** Karten im Vorrat */
export type Card = Step | 'loop';

export const isLoop = (b: Block): b is Loop => typeof b === 'object';

/**
 * Adresse eines Planteils: i = Teil des Plans, j = Karte innerhalb einer Wiederhole-Karte,
 * m = Karte in der Zauberkiste (wenn gerade eine Zauberkarte ausgeführt wird).
 */
export interface Ref {
  i: number;
  j?: number;
  m?: number;
}

export const LOOP_MIN = 2;
export const LOOP_MAX = 6;
export const LOOP_BODY_MAX = 3;
export const MAGIC_MAX = 4;

/** Farbige Trittsteine (r = rot, b = blau, y = gelb) */
export type Pad = 'r' | 'b' | 'y';
export const PADS: Pad[] = ['r', 'b', 'y'];

/** Regel: Wenn Findus auf diesem Trittstein ist, dann läuft er in diese Richtung weiter */
export interface Rule {
  when: Pad | null;
  then: Dir | null;
}

/** Code-Rätsel: eine Python-Zeile aus Wortkarten ('for' = for i in range(repeat):) */
export interface PyLine {
  cmd: Command | 'for';
  indent: number;
  repeat?: number;
}

export interface Pos {
  x: number;
  y: number;
}

/**
 * Ein Level wird als kleine Textkarte beschrieben:
 *   .  Wiese (begehbar)
 *   F  Blume (begehbar, nur Deko)
 *   T  Baum (blockiert)
 *   R  Stein (blockiert)
 *   S  Startfeld von Findus
 *   L  vergrabener Knochen (begehbar, soll ausgegraben werden)
 *   r b y  farbige Trittsteine (Regel-Rätsel, begehbar)
 */
export interface LevelDef {
  id: string;
  map: string[];
  /** Welche Karten im Vorrat liegen */
  palette: Card[];
  /** Wie viele Karten der Plan höchstens haben darf (eine Wiederhole-Karte zählt mit ihrem Inhalt) */
  slots: number;
  /** Standard: Karten-Plan. 'rules': Wenn-dann-Regeln. 'code': Python-Zeilen */
  mode?: 'plan' | 'rules' | 'code';
  prefilledCode?: PyLine[];
  solutionCode?: PyLine[];
  heading?: Dir;
  rules?: Rule[];
  solutionRules?: Rule[];
  prefilled?: Block[];
  prefilledMagic?: Command[];
  solution?: Block[];
  solutionMagic?: Command[];
  /** Ansage beim Start des Rätsels */
  intro: string;
}

export interface Tier {
  id: string;
  /** Name der Stufe, wie ihn das Kind sieht */
  name: string;
  /** Aus welcher Funki-Welt die Level stammen */
  funki: string;
  color: string;
  levels: LevelDef[];
}

export interface ParsedLevel {
  def: LevelDef;
  width: number;
  height: number;
  start: Pos;
  lanterns: Pos[];
  tiles: string[][];
}
