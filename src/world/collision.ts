import { bridgeUpDown, CONNECTS, isElement, type ElementId } from './elements';

/**
 * Wie viel Platz ein Baustein wirklich braucht, in Feld-Einheiten (ein Feld ist 1 × 1).
 * Findus stößt nur an diese Formen, nicht mehr an das ganze Feld. So kann er z.B. dicht an
 * einer Laterne oder einem Baumstamm vorbeilaufen. Die Maße passen zu den 3D-Modellen
 * (ein Feld ist dort 2 Einheiten breit, also Modellmaß / 2).
 */
export type Shape =
  | { kind: 'circle'; x: number; y: number; r: number }
  /** Rechteck: Mitte (x, y) und halbe Breite/Tiefe */
  | { kind: 'box'; x: number; y: number; hw: number; hh: number };

const circle = (r: number, x = 0, y = 0): Shape => ({ kind: 'circle', x, y, r });
const box = (hw: number, hh: number, x = 0, y = 0): Shape => ({ kind: 'box', x, y, hw, hh });

/** Rechteck, das mit dem Modell um Vierteldrehungen gedreht ist */
const turned = (hw: number, hh: number, q: number) => (q % 2 ? box(hh, hw) : box(hw, hh));

const DIRS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** Mauer und Zaun: Pfosten in der Mitte plus ein Stück zu jedem verbundenen Nachbarn */
function connected(id: 'M' | 'Z', at: (x: number, y: number) => string, x: number, y: number, post: number, half: number): Shape[] {
  const links = DIRS.filter(([dx, dy]) => CONNECTS[id]!.includes(at(x + dx, y + dy) as ElementId));
  const segs = links.length ? links : ([[1, 0], [-1, 0]] as [number, number][]);
  return [box(post, post), ...segs.map(([dx, dy]) => box(dx ? 0.25 : half, dy ? 0.25 : half, dx * 0.25, dy * 0.25))];
}

/**
 * Formen eines Feldes, relativ zur Feldmitte. Leere Liste = begehbar.
 * Felder außerhalb der Karte sind ganz gesperrt.
 */
export type TurnAt = (x: number, y: number) => number;

export function shapesAt(at: (x: number, y: number) => string, x: number, y: number, turnAt: TurnAt = () => 0): Shape[] {
  const c = at(x, y);
  if (!isElement(c)) return [box(0.5, 0.5)];
  switch (c) {
    case 'W':
    case 'X':
      return [box(0.5, 0.5)];
    case 'U':
      // Geländer an beiden Seiten der Brücke
      return bridgeUpDown(at, x, y) ? [box(0.05, 0.5, -0.45, 0), box(0.05, 0.5, 0.45, 0)] : [box(0.5, 0.05, 0, -0.45), box(0.5, 0.05, 0, 0.45)];
    case 'I':
      return [circle(0.48)];
    case 'Q':
      return [turned(0.46, 0.46, turnAt(x, y))];
    case 'S':
      return [circle(0.2)];
    case 'T':
      return [circle(0.14)]; // Stamm (die Krone ist hoch genug zum Drunterlaufen)
    case 'P':
      return [circle(0.32)]; // unterster Zweigkranz
    case 'B':
      return [circle(0.33)];
    case 'R':
      return [circle(0.3), circle(0.14, 0.27, 0.2)];
    case 'M':
      return connected('M', at, x, y, 0.16, 0.13);
    case 'Z':
      return connected('Z', at, x, y, 0.07, 0.05);
    case 'H':
      return [turned(0.43, 0.38, turnAt(x, y))];
    case 'A':
      return [turned(0.45, 0.4, turnAt(x, y))];
    case 'L':
      return [circle(0.08)];
    case 'N':
      return [circle(0.39)];
    case 'K':
      return [turned(0.3, 0.12, turnAt(x, y))];
    case 'E':
      return [circle(0.36)];
    default:
      return [];
  }
}

/**
 * Schiebt einen Kreis (Findus) aus allen Formen in seiner Nähe heraus.
 * Gibt die neue Position zurück und ob es noch eine Überlappung gibt.
 */
export function pushOut(at: (x: number, y: number) => string, px: number, py: number, r: number, turnAt: TurnAt = () => 0): { x: number; y: number; stuck: boolean } {
  let x = px;
  let y = py;
  for (let round = 0; round < 4; round++) {
    let moved = false;
    for (let ty = Math.floor(y - r) - 1; ty <= Math.floor(y + r) + 1; ty++) {
      for (let tx = Math.floor(x - r) - 1; tx <= Math.floor(x + r) + 1; tx++) {
        for (const s of shapesAt(at, tx, ty, turnAt)) {
          const sx = tx + 0.5 + s.x;
          const sy = ty + 0.5 + s.y;
          let nx: number;
          let ny: number;
          let depth: number;
          if (s.kind === 'circle') {
            const dx = x - sx;
            const dy = y - sy;
            const d = Math.hypot(dx, dy);
            depth = s.r + r - d;
            if (depth <= 0) continue;
            [nx, ny] = d > 1e-6 ? [dx / d, dy / d] : [1, 0];
          } else {
            const cx = Math.max(sx - s.hw, Math.min(x, sx + s.hw));
            const cy = Math.max(sy - s.hh, Math.min(y, sy + s.hh));
            const dx = x - cx;
            const dy = y - cy;
            const d = Math.hypot(dx, dy);
            if (d > 1e-6) {
              depth = r - d;
              if (depth <= 0) continue;
              [nx, ny] = [dx / d, dy / d];
            } else {
              // Mitte steckt im Rechteck: zur nächsten Kante hinaus
              const exits = [
                [sx + s.hw - x, 1, 0],
                [x - (sx - s.hw), -1, 0],
                [sy + s.hh - y, 0, 1],
                [y - (sy - s.hh), 0, -1],
              ].sort((a, b) => a[0] - b[0]);
              depth = exits[0][0] + r;
              [nx, ny] = [exits[0][1], exits[0][2]];
            }
          }
          x += nx * (depth + 1e-4);
          y += ny * (depth + 1e-4);
          moved = true;
        }
      }
    }
    if (!moved) return { x, y, stuck: false };
  }
  return { x, y, stuck: true };
}
