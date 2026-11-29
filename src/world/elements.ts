/**
 * Alle Bausteine der Welt. Jedes Feld der Karte enthält genau einen Baustein (ein Zeichen).
 * `solid`: Findus kann nicht hindurchlaufen.
 */
export type ElementId =
  | '.' // Wiese
  | 'D' // Weg
  | 'W' // Wasser
  | 'T' // Laubbaum
  | 'P' // Tanne
  | 'B' // Busch
  | 'F' // Blumen
  | 'G' // Pilze
  | 'R' // Stein
  | 'M' // Mauer
  | 'Z' // Zaun
  | 'Y' // Tor (im Zaun: Findus kommt durch, Tiere nur, wenn er sie hindurchtreibt)
  | 'H' // Haus
  | 'A' // Stall
  | 'L' // Laterne
  | 'N' // Brunnen
  | 'K' // Bank
  | 'E' // Heuballen
  | 'C' // Kuh
  | 'J' // Huhn
  | 'O' // Schaf
  | 'X' // Ente (schwimmt auf dem Wasser; ihr Feld ist Wasser)
  | 'U' // Brücke (über Wasser)
  | 'Q' // Kirche
  | 'V' // Gemüsegarten
  | 'I' // Berg
  | 'S' // Bauer
  | 'f'; // Funki

export interface ElementDef {
  id: ElementId;
  name: string;
  solid: boolean;
  /** Gruppe in der Bau-Leiste */
  group: 'boden' | 'natur' | 'bauen' | 'dorf' | 'tiere' | 'freunde';
}

export const ELEMENTS: ElementDef[] = [
  { id: '.', name: 'Wiese', solid: false, group: 'boden' },
  { id: 'D', name: 'Weg', solid: false, group: 'boden' },
  { id: 'W', name: 'Wasser', solid: true, group: 'boden' },
  { id: 'U', name: 'Brücke', solid: false, group: 'boden' },
  { id: 'T', name: 'Baum', solid: true, group: 'natur' },
  { id: 'P', name: 'Tanne', solid: true, group: 'natur' },
  { id: 'B', name: 'Busch', solid: true, group: 'natur' },
  { id: 'F', name: 'Blumen', solid: false, group: 'natur' },
  { id: 'G', name: 'Pilze', solid: false, group: 'natur' },
  { id: 'R', name: 'Stein', solid: true, group: 'natur' },
  { id: 'I', name: 'Berg', solid: true, group: 'natur' },
  { id: 'V', name: 'Gemüse', solid: false, group: 'natur' },
  { id: 'M', name: 'Mauer', solid: true, group: 'bauen' },
  { id: 'Z', name: 'Zaun', solid: true, group: 'bauen' },
  { id: 'Y', name: 'Tor', solid: false, group: 'bauen' },
  { id: 'H', name: 'Haus', solid: true, group: 'bauen' },
  { id: 'A', name: 'Stall', solid: true, group: 'bauen' },
  { id: 'Q', name: 'Kirche', solid: true, group: 'bauen' },
  { id: 'L', name: 'Laterne', solid: true, group: 'dorf' },
  { id: 'N', name: 'Brunnen', solid: true, group: 'dorf' },
  { id: 'K', name: 'Bank', solid: true, group: 'dorf' },
  { id: 'E', name: 'Heuballen', solid: true, group: 'dorf' },
  // Tiere laufen in der 3D-Welt herum (siehe animals.ts); ihr Feld ist nur ihr Startplatz
  { id: 'C', name: 'Kuh', solid: false, group: 'tiere' },
  { id: 'O', name: 'Schaf', solid: false, group: 'tiere' },
  { id: 'J', name: 'Huhn', solid: false, group: 'tiere' },
  // Enten schwimmen: ihr Feld ist Wasser, Findus kommt nicht hin
  { id: 'X', name: 'Ente', solid: true, group: 'tiere' },
  // Freunde in der Welt: der Bauer gibt Aufgaben, Funki sucht seine Lichter
  { id: 'S', name: 'Bauer', solid: true, group: 'freunde' },
  { id: 'f', name: 'Funki', solid: false, group: 'freunde' },
];

export const ELEMENT: Record<ElementId, ElementDef> = Object.fromEntries(ELEMENTS.map((e) => [e.id, e])) as Record<ElementId, ElementDef>;

export const isElement = (c: string): c is ElementId => c in ELEMENT;
export const isSolid = (c: string): boolean => (isElement(c) ? ELEMENT[c].solid : true);

export const ANIMALS = ['C', 'O', 'J', 'X'] as const;
export type AnimalKind = (typeof ANIMALS)[number];
export const isAnimal = (c: string): c is AnimalKind => (ANIMALS as readonly string[]).includes(c);

/** Bausteine, die man im Bauplatz drehen kann (bei den anderen sieht man keinen Unterschied) */
export const TURNABLE: ElementId[] = ['H', 'A', 'K', 'E', 'N', 'Q', 'V', 'S'];

/** Wasser, auf dem Enten schwimmen (auch unter der Brücke durch) */
export const isWater = (c: string) => c === 'W' || c === 'X' || c === 'U';

/** Mauern und Zäune verbinden sich mit Nachbarn derselben Art */
export const CONNECTS: Partial<Record<ElementId, ElementId[]>> = {
  Z: ['Z', 'M', 'Y'],
  M: ['M', 'H', 'A', 'Y'],
  Y: ['Z', 'M', 'Y'],
  U: ['W', 'X'],
};

/** Ein Tor liegt waagrecht, wenn links oder rechts Zaun oder Mauer ist, sonst senkrecht */
export function gateAcross(at: (x: number, y: number) => string, x: number, y: number): boolean {
  const side = (c: string) => c === 'Z' || c === 'M' || c === 'Y';
  return side(at(x - 1, y)) || side(at(x + 1, y)) || !(side(at(x, y - 1)) || side(at(x, y + 1)));
}

/** Eine Brücke führt senkrecht über das Wasser, wenn links und rechts Wasser ist, sonst waagrecht */
export function bridgeUpDown(at: (x: number, y: number) => string, x: number, y: number): boolean {
  const water = (c: string) => c === 'W' || c === 'X';
  return water(at(x - 1, y)) || water(at(x + 1, y));
}
