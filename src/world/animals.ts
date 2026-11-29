import { pushOut } from './collision';
import { isAnimal, type AnimalKind } from './elements';
import { cell, reachable, turnAt, type Pos, type WorldMap } from './world';

/**
 * Tiere (Kuh, Schaf, Huhn) laufen gemächlich in der Welt herum.
 * Ihr Weidegebiet sind alle Felder, die sie von ihrem Startfeld aus erreichen können:
 * Steht ein Tier in einem geschlossenen Zaun (oder einer Mauer), bleibt es darin.
 * Ist der Zaun offen oder steht das Tier draußen, läuft es überall herum.
 */
export const SPEC: Record<AnimalKind, { speed: number; radius: number; pause: [number, number]; range: number }> = {
  C: { speed: 0.45, radius: 0.3, pause: [2, 6], range: 4 },
  O: { speed: 0.55, radius: 0.24, pause: [1.5, 5], range: 4 },
  J: { speed: 0.9, radius: 0.12, pause: [0.4, 2], range: 3 },
};

export interface Animal {
  kind: AnimalKind;
  x: number;
  y: number;
  /** Blickrichtung wie bei Findus: (sin, cos) in Karten-Koordinaten */
  heading: number;
  target: Pos | null;
  wait: number;
  /** Wie lange das Tier schon kaum vorankommt */
  stuck: number;
  /** Felder, auf denen das Tier laufen darf ("x,y") */
  pasture: Set<string>;
  /** Läuft gerade (für die Bein-Animation) */
  moving: boolean;
}

/** Alle Tiere einer Welt an ihren Startplätzen */
export function spawnAnimals(w: WorldMap, rnd: () => number = Math.random): Animal[] {
  const out: Animal[] = [];
  w.rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (!isAnimal(c)) return;
      out.push({
        kind: c,
        x: x + 0.5,
        y: y + 0.5,
        heading: -turnAt(w, x, y) * (Math.PI / 2),
        target: null,
        wait: rnd() * 2,
        stuck: 0,
        pasture: reachable(w, { x, y }),
        moving: false,
      });
    }),
  );
  return out;
}

const key = (x: number, y: number) => `${Math.floor(x)},${Math.floor(y)}`;

function pickTarget(a: Animal, rnd: () => number): Pos | null {
  const range = SPEC[a.kind].range;
  const near = [...a.pasture].filter((k) => {
    const [x, y] = k.split(',').map(Number);
    return Math.abs(x + 0.5 - a.x) <= range && Math.abs(y + 0.5 - a.y) <= range;
  });
  if (!near.length) return null;
  const [x, y] = near[Math.floor(rnd() * near.length) % near.length].split(',').map(Number);
  return { x: x + 0.2 + rnd() * 0.6, y: y + 0.2 + rnd() * 0.6 };
}

/**
 * Ein Zeitschritt für ein Tier. `others` sind Findus und die anderen Tiere (Kreise),
 * denen es nicht zu nahe kommt.
 */
export function stepAnimal(a: Animal, w: WorldMap, dt: number, others: { x: number; y: number; r: number }[], rnd: () => number = Math.random) {
  const spec = SPEC[a.kind];
  a.moving = false;
  if (a.wait > 0) {
    a.wait -= dt;
    return;
  }
  a.target ??= pickTarget(a, rnd);
  if (!a.target) {
    a.wait = spec.pause[1];
    return;
  }
  const dx = a.target.x - a.x;
  const dy = a.target.y - a.y;
  const dist = Math.hypot(dx, dy);
  const rest = () => {
    a.target = null;
    a.stuck = 0;
    a.wait = spec.pause[0] + rnd() * (spec.pause[1] - spec.pause[0]);
  };
  if (dist < 0.08) return rest();

  // Sanft in die Laufrichtung drehen
  const want = Math.atan2(dx, dy);
  const diff = Math.atan2(Math.sin(want - a.heading), Math.cos(want - a.heading));
  a.heading += Math.sign(diff) * Math.min(Math.abs(diff), dt * 4);
  if (Math.abs(diff) > 1) return; // erst umdrehen

  const step = Math.min(dist, spec.speed * dt);
  let nx = a.x + (dx / dist) * step;
  let ny = a.y + (dy / dist) * step;
  const out = pushOut((x, y) => cell(w, x, y), nx, ny, spec.radius, (x, y) => turnAt(w, x, y));
  nx = out.x;
  ny = out.y;
  // Nicht aus dem Weidegebiet hinaus und niemandem auf die Füße treten
  const blockedByOther = others.some((o) => Math.hypot(o.x - nx, o.y - ny) < o.r + spec.radius && Math.hypot(o.x - nx, o.y - ny) < Math.hypot(o.x - a.x, o.y - a.y));
  if (out.stuck || !a.pasture.has(key(nx, ny)) || blockedByOther) {
    a.stuck += dt;
    if (a.stuck > 0.6) rest();
    return;
  }
  const moved = Math.hypot(nx - a.x, ny - a.y);
  a.stuck = moved < step * 0.2 ? a.stuck + dt : 0;
  if (a.stuck > 1) return rest();
  a.x = nx;
  a.y = ny;
  a.moving = moved > 1e-4;
}
