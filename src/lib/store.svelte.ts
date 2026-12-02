import { sampleWorld, sanitize, type WorldMap } from '../world/world';
import type { DayTime, Weather } from '../three/atmosphere';
import type { SchoolKind } from '../engine/school';
import { fresh, unlockedIds, type AlbumItem, type AlbumState } from './album';

/** Alles, was Findus Welt sich merkt (im Browser, localStorage) */
interface Saved {
  worlds: WorldMap[];
  /** Gelöste Rätsel und ihre Sterne (1 bis 3) */
  stars: Record<string, number>;
  /** Zuletzt gespieltes Rätsel (damit im Endlos-Modus nicht dasselbe kommt) */
  last?: string;
  voice: boolean;
  /** Wie viele Rätsel insgesamt gelöst wurden, auch Wiederholungen nach allen 34 */
  total: number;
  /** Tageszeit und Wetter beim Rundgang */
  time: DayTime;
  weather: Weather;
  /** Erledigte Aufgaben für den Bauern und gefundene Lichter-Runden für Funki */
  helped: number;
  sparks: number;
  lastTask?: string;
  /** Erlebnisse für Sticker (herd, splash, night, snow, memory, tracks, count) */
  flags: string[];
  /** Was Findus trägt */
  outfit: { collar: string; hat: string };
  /** Schon gemeldete Album-Sachen */
  seen: string[];
  /** Wie viele „?“ schon geöffnet wurden (für die Abwechslung der Mini-Games) */
  questions: number;
  /** Lesen, Vorlesen und Rechnen: gute Runden (mind. 2 Sterne), daraus ergibt sich die Stufe */
  school: Record<SchoolKind, number>;
  /** Elternbereich: Buchstaben, die das Kind in der Schule schon gelernt hat (leer = alle) */
  letters: string[];
}

const KEY = 'findus-welt.v1';

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : null;
    const worlds = Array.isArray(data?.worlds) ? data.worlds.map(sanitize).filter(Boolean) : [];
    const stars = data?.stars && typeof data.stars === 'object' ? data.stars : {};
    return {
      worlds: worlds.length ? worlds : [sampleWorld()],
      stars,
      total: Number.isFinite(data?.total) ? Math.max(data.total, Object.keys(stars).length) : Object.keys(stars).length,
      last: typeof data?.last === 'string' ? data.last : undefined,
      voice: data?.voice !== false,
      time: ['tag', 'abend', 'nacht'].includes(data?.time) ? data.time : 'tag',
      weather: ['sonne', 'regen', 'schnee'].includes(data?.weather) ? data.weather : 'sonne',
      helped: Number.isFinite(data?.helped) ? data.helped : 0,
      sparks: Number.isFinite(data?.sparks) ? data.sparks : 0,
      lastTask: typeof data?.lastTask === 'string' ? data.lastTask : undefined,
      flags: Array.isArray(data?.flags) ? data.flags.filter((f: unknown) => typeof f === 'string') : [],
      outfit: {
        collar: typeof data?.outfit?.collar === 'string' ? data.outfit.collar : 'collar-rot',
        hat: typeof data?.outfit?.hat === 'string' ? data.outfit.hat : 'hat-ohne',
      },
      seen: Array.isArray(data?.seen) ? data.seen : [],
      questions: Number.isFinite(data?.questions) ? data.questions : 0,
      school: {
        lesen: Number.isFinite(data?.school?.lesen) ? data.school.lesen : 0,
        rechnen: Number.isFinite(data?.school?.rechnen) ? data.school.rechnen : 0,
        vorlesen: Number.isFinite(data?.school?.vorlesen) ? data.school.vorlesen : 0,
      },
      letters: Array.isArray(data?.letters) ? data.letters.filter((l: unknown) => typeof l === 'string') : [],
    };
  } catch {
    return { worlds: [sampleWorld()], stars: {}, voice: true, total: 0, time: 'tag', weather: 'sonne', helped: 0, sparks: 0, flags: [], outfit: { collar: 'collar-rot', hat: 'hat-ohne' }, seen: [], questions: 0, school: { lesen: 0, rechnen: 0, vorlesen: 0 }, letters: [] };
  }
}

export const store: Saved = $state(load());

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify($state.snapshot(store)));
  } catch {
    // Speicher voll oder gesperrt (privates Fenster): dann eben nur für diese Sitzung
  }
}

export function getWorld(id: string): WorldMap | undefined {
  return store.worlds.find((w) => w.id === id);
}

export function putWorld(w: WorldMap) {
  const i = store.worlds.findIndex((x) => x.id === w.id);
  if (i >= 0) store.worlds[i] = w;
  else store.worlds.unshift(w);
  save();
}

export function deleteWorld(id: string) {
  store.worlds = store.worlds.filter((w) => w.id !== id);
  save();
}

export function solve(levelId: string, stars: number) {
  store.stars[levelId] = Math.max(store.stars[levelId] ?? 0, stars);
  store.total = (store.total ?? 0) + 1;
  store.last = levelId;
  save();
}

export const solvedIds = () => Object.keys(store.stars);

export function albumState(): AlbumState {
  return { total: store.total, solved: Object.keys(store.stars), helped: store.helped, sparks: store.sparks, flags: store.flags };
}

export const isUnlocked = (id: string) => unlockedIds(albumState()).includes(id);

/** Ein Erlebnis merken (für Sticker) */
export function flag(id: string) {
  if (store.flags.includes(id)) return;
  store.flags = [...store.flags, id];
  save();
}

/** Neu Freigeschaltetes, das noch nicht gemeldet wurde (wird als gemeldet markiert) */
export function announce(): AlbumItem[] {
  const items = fresh(albumState(), store.seen);
  if (items.length) {
    store.seen = [...store.seen, ...items.map((i) => i.id)];
    save();
  }
  return items;
}

/** Lesen, Vorlesen oder Rechnen geschafft: zählt als gelöstes Rätsel, ab 2 Sternen geht es Richtung nächste Stufe */
export function schoolWin(kind: SchoolKind, stars: number) {
  if (stars <= 0) return;
  store.total += 1;
  if (stars >= 2) store.school[kind] += 1;
  if (!store.flags.includes(kind)) store.flags = [...store.flags, kind];
  save();
}
