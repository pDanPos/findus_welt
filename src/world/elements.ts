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
  | 'H' // Haus
  | 'A' // Stall
  | 'L' // Laterne
  | 'N' // Brunnen
  | 'K' // Bank
  | 'E' // Heuballen
  | 'C'; // Kuh

export interface ElementDef {
  id: ElementId;
  name: string;
  solid: boolean;
  /** Gruppe in der Bau-Leiste */
  group: 'boden' | 'natur' | 'bauen' | 'dorf';
}

export const ELEMENTS: ElementDef[] = [
  { id: '.', name: 'Wiese', solid: false, group: 'boden' },
  { id: 'D', name: 'Weg', solid: false, group: 'boden' },
  { id: 'W', name: 'Wasser', solid: true, group: 'boden' },
  { id: 'T', name: 'Baum', solid: true, group: 'natur' },
  { id: 'P', name: 'Tanne', solid: true, group: 'natur' },
  { id: 'B', name: 'Busch', solid: true, group: 'natur' },
  { id: 'F', name: 'Blumen', solid: false, group: 'natur' },
  { id: 'G', name: 'Pilze', solid: false, group: 'natur' },
  { id: 'R', name: 'Stein', solid: true, group: 'natur' },
  { id: 'M', name: 'Mauer', solid: true, group: 'bauen' },
  { id: 'Z', name: 'Zaun', solid: true, group: 'bauen' },
  { id: 'H', name: 'Haus', solid: true, group: 'bauen' },
  { id: 'A', name: 'Stall', solid: true, group: 'bauen' },
  { id: 'L', name: 'Laterne', solid: true, group: 'dorf' },
  { id: 'N', name: 'Brunnen', solid: true, group: 'dorf' },
  { id: 'K', name: 'Bank', solid: true, group: 'dorf' },
  { id: 'E', name: 'Heuballen', solid: true, group: 'dorf' },
  { id: 'C', name: 'Kuh', solid: true, group: 'dorf' },
];

export const ELEMENT: Record<ElementId, ElementDef> = Object.fromEntries(ELEMENTS.map((e) => [e.id, e])) as Record<ElementId, ElementDef>;

export const isElement = (c: string): c is ElementId => c in ELEMENT;
export const isSolid = (c: string): boolean => (isElement(c) ? ELEMENT[c].solid : true);

/** Mauern und Zäune verbinden sich mit Nachbarn derselben Art */
export const CONNECTS: Partial<Record<ElementId, ElementId[]>> = {
  M: ['M', 'H', 'A'],
  Z: ['Z', 'M'],
};
