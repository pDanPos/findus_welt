/** Feste Zufallszahl pro Feld, damit die Welt beim nächsten Mal gleich aussieht (0 bis 1) */
export function seeded(x: number, y: number, k = 0): number {
  let h = (x * 374761393 + y * 668265263 + k * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Vierteldrehungen (0 bis 3), um die Häuser, Ställe und Bänke auf einem Feld gedreht sind */
export const quarterTurns = (x: number, y: number) => Math.floor(seeded(x, y, 9) * 4);
