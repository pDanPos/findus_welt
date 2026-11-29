import { sampleWorld, sanitize, type WorldMap } from '../world/world';
import type { DayTime, Weather } from '../three/atmosphere';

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
    };
  } catch {
    return { worlds: [sampleWorld()], stars: {}, voice: true, total: 0, time: 'tag', weather: 'sonne', helped: 0, sparks: 0 };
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
