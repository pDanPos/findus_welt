import { pushOut } from './collision';
import { isAnimal, isSolid, isWater, type AnimalKind } from './elements';
import { cell, reachable, turnAt, type Pos, type WorldMap } from './world';

/**
 * Tiere (Kuh, Schaf, Huhn) laufen gemächlich in der Welt herum.
 * Ihr Weidegebiet sind alle Felder, die sie von ihrem Startfeld aus erreichen können:
 * Steht ein Tier in einem geschlossenen Zaun (oder einer Mauer), bleibt es darin.
 * Ist der Zaun offen oder steht das Tier draußen, läuft es überall herum.
 */
export const SPEC: Record<AnimalKind, { speed: number; radius: number; pause: [number, number]; range: number; shy: number; run: number }> = {
  // shy: so nah darf Findus kommen, bevor das Tier wegläuft (0 = gar nicht); run: Tempo auf der Flucht
  C: { speed: 0.45, radius: 0.3, pause: [2, 6], range: 4, shy: 0, run: 0 },
  O: { speed: 0.55, radius: 0.24, pause: [1.5, 5], range: 4, shy: 1.7, run: 1.9 },
  J: { speed: 0.9, radius: 0.12, pause: [0.4, 2], range: 3, shy: 1.4, run: 2.6 },
  X: { speed: 0.5, radius: 0.14, pause: [1, 4], range: 3, shy: 1.6, run: 1.3 },
};

/** Weidegebiet: alles, was das Tier erreicht, ohne durch ein Tor zu gehen */
export function pastureFrom(w: WorldMap, x: number, y: number, kind?: AnimalKind): Set<string> {
  if (kind === 'X') return pond(w, Math.floor(x), Math.floor(y));
  return reachable(w, { x: Math.floor(x), y: Math.floor(y) }, (c) => c === 'Y');
}

/** Enten: zusammenhängendes Wasser (auch unter Brücken) */
function pond(w: WorldMap, x0: number, y0: number): Set<string> {
  const seen = new Set<string>([`${x0},${y0}`]);
  const queue = [[x0, y0]];
  while (queue.length) {
    const [x, y] = queue.shift()!;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const k = `${x + dx},${y + dy}`;
      if (seen.has(k) || !isWater(cell(w, x + dx, y + dy))) continue;
      seen.add(k);
      queue.push([x + dx, y + dy]);
    }
  }
  return seen;
}

/** Enten schwimmen frei, solange sie (mit ihrem Radius) ganz auf dem Wasser bleiben */
function swim(a: Animal, x: number, y: number): { x: number; y: number; stuck: boolean } {
  const r = SPEC[a.kind].radius;
  const ok = [
    [-r, -r],
    [r, -r],
    [-r, r],
    [r, r],
  ].every(([dx, dy]) => a.pasture.has(key(x + dx, y + dy)));
  return ok ? { x, y, stuck: false } : { x: a.x, y: a.y, stuck: true };
}

/** Bewegt ein Tier ein Stück: an Land mit Zusammenstößen, Enten auf dem Wasser */
function moveTo(a: Animal, w: WorldMap, x: number, y: number) {
  if (a.kind === 'X') return swim(a, x, y);
  return pushOut((x, y) => cell(w, x, y), x, y, SPEC[a.kind].radius, (x, y) => turnAt(w, x, y));
}

/** Wie viele Felder frei begehbar sind (ohne Tore als Wand) */
function freeTiles(w: WorldMap): number {
  return w.rows.reduce((n, r) => n + [...r].filter((c) => !isSolid(c)).length, 0);
}

/** Steht das Tier in einem Gehege? (sein Weidegebiet ist ein kleiner, abgeschlossener Teil der Welt) */
export function isPenned(a: Animal, w: WorldMap): boolean {
  return a.pasture.size < freeTiles(w) / 2;
}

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
  /** Sekunden, die das Tier noch vor Findus wegläuft */
  flee: number;
  /** Wovor es wegläuft */
  from: Pos | null;
  /** Schläft (Hühner in der Nacht) */
  asleep: boolean;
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
        pasture: pastureFrom(w, x, y, c),
        moving: false,
        flee: 0,
        from: null,
        asleep: false,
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

/** Findus bellt: Hühner und Schafe in der Nähe laufen weg. Gibt zurück, ob das Tier erschrocken ist. */
export function scare(a: Animal, from: Pos, radius = 4): boolean {
  const d = Math.hypot(a.x - from.x, a.y - from.y);
  if (d > radius) return false;
  if (SPEC[a.kind].run > 0 && !a.asleep) {
    a.flee = Math.max(a.flee, 1.6);
    a.from = { ...from };
  }
  return true;
}

/** Ergebnis eines Schritts: 'penned' = das Tier ist gerade in ein Gehege getrieben worden */
export type AnimalEvent = 'penned' | 'freed' | null;

/** Weglaufen: weg von Findus, wenn es geradeaus nicht geht, schräg daran vorbei */
function run(a: Animal, w: WorldMap, dt: number): boolean {
  const spec = SPEC[a.kind];
  const from = a.from!;
  const away = Math.atan2(a.x - from.x, a.y - from.y);
  const step = spec.run * dt;
  for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
    const h = away + turn;
    const out = moveTo(a, w, a.x + Math.sin(h) * step, a.y + Math.cos(h) * step);
    if (out.stuck || (a.kind !== 'X' && isSolid(cell(w, Math.floor(out.x), Math.floor(out.y))))) continue;
    if (Math.hypot(out.x - a.x, out.y - a.y) < step * 0.4) continue;
    const diff = Math.atan2(Math.sin(h - a.heading), Math.cos(h - a.heading));
    a.heading += Math.sign(diff) * Math.min(Math.abs(diff), dt * 9);
    a.x = out.x;
    a.y = out.y;
    a.moving = true;
    return true;
  }
  return false;
}

/**
 * Ein Zeitschritt für ein Tier. `others` sind Findus und die anderen Tiere (Kreise),
 * denen es nicht zu nahe kommt. `findus`: kommt er einem scheuen Tier zu nahe, läuft es weg.
 * So kann Findus Schafe (und Hühner) durch ein Tor in ein Gehege treiben.
 */
export function stepAnimal(
  a: Animal,
  w: WorldMap,
  dt: number,
  others: { x: number; y: number; r: number }[],
  rnd: () => number = Math.random,
  findus?: Pos,
): AnimalEvent {
  const spec = SPEC[a.kind];
  a.moving = false;
  if (a.asleep) return null;
  if (findus && spec.shy && Math.hypot(findus.x - a.x, findus.y - a.y) < spec.shy) {
    a.flee = Math.max(a.flee, 0.5);
    a.from = { ...findus };
  }
  if (a.flee > 0 && a.from) {
    a.flee -= dt;
    const ran = run(a, w, dt);
    // Nie auf dem Tor stehen bleiben
    if (a.flee <= 0 && cell(w, Math.floor(a.x), Math.floor(a.y)) === 'Y') a.flee = ran ? 0.2 : 0;
    if (a.flee > 0) return null;
    // Neues Weidegebiet dort, wo das Tier jetzt steht
    const was = isPenned(a, w);
    a.pasture = pastureFrom(w, a.x, a.y, a.kind);
    a.target = null;
    a.wait = 0.5 + rnd();
    a.from = null;
    const now = isPenned(a, w);
    return now && !was ? 'penned' : was && !now ? 'freed' : null;
  }
  if (a.wait > 0) {
    a.wait -= dt;
    return null;
  }
  a.target ??= pickTarget(a, rnd);
  if (!a.target) {
    a.wait = spec.pause[1];
    return null;
  }
  const dx = a.target.x - a.x;
  const dy = a.target.y - a.y;
  const dist = Math.hypot(dx, dy);
  const rest = () => {
    a.target = null;
    a.stuck = 0;
    a.wait = spec.pause[0] + rnd() * (spec.pause[1] - spec.pause[0]);
  };
  if (dist < 0.08) {
    rest();
    return null;
  }

  // Sanft in die Laufrichtung drehen
  const want = Math.atan2(dx, dy);
  const diff = Math.atan2(Math.sin(want - a.heading), Math.cos(want - a.heading));
  a.heading += Math.sign(diff) * Math.min(Math.abs(diff), dt * 4);
  if (Math.abs(diff) > 1) return null; // erst umdrehen

  const step = Math.min(dist, spec.speed * dt);
  let nx = a.x + (dx / dist) * step;
  let ny = a.y + (dy / dist) * step;
  const out = moveTo(a, w, nx, ny);
  nx = out.x;
  ny = out.y;
  // Nicht aus dem Weidegebiet hinaus und niemandem auf die Füße treten
  const blockedByOther = others.some((o) => Math.hypot(o.x - nx, o.y - ny) < o.r + spec.radius && Math.hypot(o.x - nx, o.y - ny) < Math.hypot(o.x - a.x, o.y - a.y));
  if (out.stuck || !a.pasture.has(key(nx, ny)) || blockedByOther) {
    a.stuck += dt;
    if (a.stuck > 0.6) rest();
    return null;
  }
  const moved = Math.hypot(nx - a.x, ny - a.y);
  a.stuck = moved < step * 0.2 ? a.stuck + dt : 0;
  if (a.stuck > 1) {
    rest();
    return null;
  }
  a.x = nx;
  a.y = ny;
  a.moving = moved > 1e-4;
  return null;
}
