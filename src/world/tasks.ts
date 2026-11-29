import { isAnimal, type AnimalKind } from './elements';
import { reachable, type WorldMap } from './world';

/**
 * Aufgaben des Bauern. Er sucht sich nur Aufgaben aus, die in dieser Welt auch gehen:
 * kein „Treib ein Schaf ins Gehege“ ohne Tor, kein „Lauf über die Brücke“ ohne Brücke.
 */
export type TaskKind = 'herd' | 'flowers' | 'cow' | 'bridge' | 'well' | 'church' | 'veggies' | 'puzzle' | 'ducks';

export interface Task {
  kind: TaskKind;
  /** Was der Bauer sagt */
  text: string;
  /** Kurz für die Anzeige oben */
  short: string;
  need: number;
  got: number;
  /** Schon besuchte Felder ("x,y"), damit dieselbe Blume nicht zweimal zählt */
  seen: string[];
  animal?: AnimalKind;
}

export type TaskEvent =
  | { type: 'tile'; x: number; y: number; cell: string }
  | { type: 'bark'; near: AnimalKind[] }
  | { type: 'herd'; kind: AnimalKind }
  | { type: 'puzzle' };

function count(w: WorldMap, ids: string, inReach: Set<string>) {
  let n = 0;
  w.rows.forEach((r, y) => [...r].forEach((c, x) => ids.includes(c) && near(inReach, x, y) && n++));
  return n;
}

/** Ist das Feld selbst oder ein Nachbar für Findus erreichbar? (Brunnen und Kirche sind fest) */
function near(inReach: Set<string>, x: number, y: number) {
  return [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].some(([dx, dy]) => inReach.has(`${x + dx},${y + dy}`));
}

/** Welche Aufgaben in dieser Welt möglich sind */
export function possibleTasks(w: WorldMap): TaskKind[] {
  const inReach = reachable(w);
  const animals = new Set<string>();
  w.rows.forEach((r) => [...r].forEach((c) => isAnimal(c) && animals.add(c)));
  const out: TaskKind[] = ['puzzle'];
  if (count(w, 'Y', inReach) && (animals.has('O') || animals.has('J'))) out.push('herd');
  if (count(w, 'F', inReach) >= 3) out.push('flowers');
  if (animals.has('C')) out.push('cow');
  if (animals.has('X')) out.push('ducks');
  if (count(w, 'U', inReach)) out.push('bridge');
  if (count(w, 'N', inReach)) out.push('well');
  if (count(w, 'Q', inReach)) out.push('church');
  if (count(w, 'V', inReach) >= 2) out.push('veggies');
  return out;
}

export function makeTask(kind: TaskKind, w: WorldMap): Task {
  const base = { kind, got: 0, seen: [] as string[] };
  switch (kind) {
    case 'herd': {
      const sheep = w.rows.some((r) => r.includes('O'));
      return {
        ...base,
        animal: sheep ? 'O' : 'J',
        need: 1,
        text: sheep ? 'Grüezi Findus! Ein Schaf ist ausgebüxt. Treib es durch das Tor ins Gehege!' : 'Grüezi Findus! Treib ein Huhn durch das Tor ins Gehege!',
        short: sheep ? 'Treib ein Schaf ins Gehege' : 'Treib ein Huhn ins Gehege',
      };
    }
    case 'flowers':
      return { ...base, need: 3, text: 'Grüezi Findus! Schnupper an drei verschiedenen Blumen.', short: 'Schnupper an 3 Blumen' };
    case 'cow':
      return { ...base, need: 1, text: 'Grüezi Findus! Sag der Kuh Hallo. Lauf hin und bell!', short: 'Bell die Kuh an' };
    case 'ducks':
      return { ...base, need: 1, text: 'Grüezi Findus! Die Enten schlafen am Teich. Weck sie mit einem Wuff!', short: 'Bell die Enten an' };
    case 'bridge':
      return { ...base, need: 1, text: 'Grüezi Findus! Lauf einmal über die Brücke.', short: 'Lauf über die Brücke' };
    case 'well':
      return { ...base, need: 1, text: 'Grüezi Findus! Ich habe Durst. Lauf zum Brunnen!', short: 'Lauf zum Brunnen' };
    case 'church':
      return { ...base, need: 1, text: 'Grüezi Findus! Lauf zur Kirche und hör die Glocke läuten.', short: 'Lauf zur Kirche' };
    case 'veggies':
      return { ...base, need: 2, text: 'Grüezi Findus! Schau nach meinem Gemüse. Lauf durch zwei Gemüsebeete.', short: 'Besuch 2 Gemüsebeete' };
    case 'puzzle':
      return { ...base, need: 1, text: 'Grüezi Findus! Lös ein Rätsel, dann bekommst du eine Belohnung.', short: 'Lös ein Rätsel' };
  }
}

/** Nächste Aufgabe: zufällig, aber nicht dieselbe wie zuletzt */
export function nextTask(w: WorldMap, last?: TaskKind, rnd: () => number = Math.random): Task {
  const options = possibleTasks(w);
  const pool = options.length > 1 ? options.filter((k) => k !== last) : options;
  return makeTask(pool[Math.floor(rnd() * pool.length) % pool.length], w);
}

const touches = (e: TaskEvent, ids: string, w: WorldMap) => {
  if (e.type !== 'tile') return false;
  return [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].some(([dx, dy]) => ids.includes(w.rows[e.y + dy]?.[e.x + dx] ?? '#'));
};

/** Ein Ereignis auswerten. Gibt true zurück, wenn die Aufgabe jetzt erfüllt ist. */
export function advance(t: Task, e: TaskEvent, w: WorldMap): boolean {
  if (t.got >= t.need) return true;
  const mark = (k: string) => {
    if (t.seen.includes(k)) return;
    t.seen.push(k);
    t.got++;
  };
  switch (t.kind) {
    case 'herd':
      if (e.type === 'herd' && e.kind === t.animal) t.got++;
      break;
    case 'flowers':
      if (e.type === 'tile' && e.cell === 'F') mark(`${e.x},${e.y}`);
      break;
    case 'veggies':
      if (e.type === 'tile' && e.cell === 'V') mark(`${e.x},${e.y}`);
      break;
    case 'cow':
      if (e.type === 'bark' && e.near.includes('C')) t.got++;
      break;
    case 'ducks':
      if (e.type === 'bark' && e.near.includes('X')) t.got++;
      break;
    case 'bridge':
      if (e.type === 'tile' && e.cell === 'U') t.got++;
      break;
    case 'well':
      if (touches(e, 'N', w)) t.got++;
      break;
    case 'church':
      if (touches(e, 'Q', w)) t.got++;
      break;
    case 'puzzle':
      if (e.type === 'puzzle') t.got++;
      break;
  }
  return t.got >= t.need;
}
