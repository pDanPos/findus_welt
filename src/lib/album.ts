import { ALL_LEVELS, TIERS } from '../engine/levels';

/**
 * Das Sammelalbum: Halsbänder und Hüte für Findus und Sticker für besondere Erlebnisse.
 * Alles wird durch Spielen freigeschaltet (Rätsel, Aufgaben vom Bauern, Funkis Lichter, Entdeckungen).
 */
export interface AlbumState {
  /** Alle gelösten Rätsel und Mini-Games zusammen */
  total: number;
  /** Gelöste Funki-Rätsel (Level-Ids) */
  solved: string[];
  helped: number;
  sparks: number;
  /** Erlebnisse: herd, splash, night, snow, memory, tracks, count, lesen, rechnen */
  flags: string[];
}

export type ItemKind = 'collar' | 'hat' | 'sticker';

export interface AlbumItem {
  id: string;
  kind: ItemKind;
  name: string;
  /** Wie man es bekommt */
  hint: string;
  /** Halsbandfarbe */
  color?: string;
  emoji?: string;
  has(s: AlbumState): boolean;
}

const always = () => true;
const total = (n: number) => (s: AlbumState) => s.total >= n;

export const COLLARS: AlbumItem[] = [
  { id: 'collar-rot', kind: 'collar', name: 'Rotes Halsband', color: '#d83a3a', hint: 'Hat Findus schon immer', has: always },
  { id: 'collar-blau', kind: 'collar', name: 'Blaues Halsband', color: '#2f7fd8', hint: '3 Rätsel lösen', has: total(3) },
  { id: 'collar-gruen', kind: 'collar', name: 'Grünes Halsband', color: '#3aa856', hint: '8 Rätsel lösen', has: total(8) },
  { id: 'collar-rosa', kind: 'collar', name: 'Rosa Halsband', color: '#ff7bb0', hint: '2 Runden Funkis Lichter finden', has: (s) => s.sparks >= 2 },
  { id: 'collar-gold', kind: 'collar', name: 'Goldenes Halsband', color: '#e8b923', hint: '20 Rätsel lösen', has: total(20) },
  { id: 'collar-glocke', kind: 'collar', name: 'Halsband mit Kuhglocke', color: '#6d4c41', hint: '5 Aufgaben für den Bauern', has: (s) => s.helped >= 5 },
];

export const HATS: AlbumItem[] = [
  { id: 'hat-ohne', kind: 'hat', name: 'Ohne Hut', emoji: '🐶', hint: 'Immer da', has: always },
  { id: 'hat-senn', kind: 'hat', name: 'Sennenhut', emoji: '🎩', hint: '5 Rätsel lösen', has: total(5) },
  { id: 'hat-blumen', kind: 'hat', name: 'Blumenkranz', emoji: '🌼', hint: '2 Aufgaben für den Bauern', has: (s) => s.helped >= 2 },
  { id: 'hat-fuehler', kind: 'hat', name: 'Funki-Fühler', emoji: '✨', hint: '1 Runde Funkis Lichter finden', has: (s) => s.sparks >= 1 },
  { id: 'hat-muetze', kind: 'hat', name: 'Wintermütze', emoji: '🧶', hint: 'Im Schnee spazieren', has: (s) => s.flags.includes('snow') },
  { id: 'hat-krone', kind: 'hat', name: 'Krone', emoji: '👑', hint: `Alle ${ALL_LEVELS.length} Funki-Rätsel lösen`, has: (s) => ALL_LEVELS.every((l) => s.solved.includes(l.id)) },
];

const tierEmoji: Record<string, string> = { wiese: '🌼', wald: '🌲', hoehle: '🪨', fluss: '🏞️', schreib: '✍️', profi: '🎓' };

export const STICKERS: AlbumItem[] = [
  { id: 's-knochen', kind: 'sticker', name: 'Erster Knochen', emoji: '🦴', hint: 'Ein Rätsel lösen', has: total(1) },
  ...TIERS.map(
    (t): AlbumItem => ({
      id: `s-${t.id}`,
      kind: 'sticker',
      name: t.name,
      emoji: tierEmoji[t.id] ?? '⭐',
      hint: `Alle Rätsel der Stufe ${t.name} lösen`,
      has: (s) => t.levels.every((l) => s.solved.includes(l.id)),
    }),
  ),
  { id: 's-hirte', kind: 'sticker', name: 'Hütehund', emoji: '🐑', hint: 'Ein Tier ins Gehege treiben', has: (s) => s.flags.includes('herd') },
  { id: 's-pfuetze', kind: 'sticker', name: 'Pfützenspringer', emoji: '💦', hint: 'Im Regen in eine Pfütze springen', has: (s) => s.flags.includes('splash') },
  { id: 's-nacht', kind: 'sticker', name: 'Nachtwanderer', emoji: '🌙', hint: 'Nachts spazieren', has: (s) => s.flags.includes('night') },
  { id: 's-schnee', kind: 'sticker', name: 'Schneehund', emoji: '❄️', hint: 'Im Schnee spazieren', has: (s) => s.flags.includes('snow') },
  { id: 's-bauer', kind: 'sticker', name: 'Bauernhelfer', emoji: '👨‍🌾', hint: '3 Aufgaben für den Bauern', has: (s) => s.helped >= 3 },
  { id: 's-funki', kind: 'sticker', name: 'Funkis Freund', emoji: '💡', hint: 'Funkis Lichter finden', has: (s) => s.sparks >= 1 },
  { id: 's-memory', kind: 'sticker', name: 'Memory-Meister', emoji: '🃏', hint: 'Ein Memory schaffen', has: (s) => s.flags.includes('memory') },
  { id: 's-spuren', kind: 'sticker', name: 'Spurenleser', emoji: '🐾', hint: 'Eine Spur richtig lesen', has: (s) => s.flags.includes('tracks') },
  { id: 's-zaehlen', kind: 'sticker', name: 'Rechenprofi', emoji: '🔢', hint: 'Eine Zählaufgabe lösen', has: (s) => s.flags.includes('count') },
  { id: 's-lesen', kind: 'sticker', name: 'Leseratte', emoji: '📖', hint: 'Eine Leserunde schaffen', has: (s) => s.flags.includes('lesen') || s.flags.includes('vorlesen') },
  { id: 's-rechnen', kind: 'sticker', name: 'Rechenkünstler', emoji: '➕', hint: 'Eine Rechenrunde schaffen', has: (s) => s.flags.includes('rechnen') },
  { id: 's-sammler', kind: 'sticker', name: 'Knochensammler', emoji: '🏆', hint: '50 Rätsel lösen', has: total(50) },
];

export const ALL_ITEMS: AlbumItem[] = [...COLLARS, ...HATS, ...STICKERS];

export function unlockedIds(s: AlbumState): string[] {
  return ALL_ITEMS.filter((i) => i.has(s)).map((i) => i.id);
}

/** Was neu freigeschaltet ist und noch nicht gezeigt wurde */
export function fresh(s: AlbumState, seen: string[]): AlbumItem[] {
  return ALL_ITEMS.filter((i) => i.has(s) && !seen.includes(i.id) && !i.has({ total: 0, solved: [], helped: 0, sparks: 0, flags: [] }));
}

export const collarColor = (id: string) => COLLARS.find((c) => c.id === id)?.color ?? '#d83a3a';
