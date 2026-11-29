import { sampleWorld, sanitize, type WorldMap } from '../world/world';

/** Alles, was Findus Welt sich merkt (im Browser, localStorage) */
interface Saved {
  worlds: WorldMap[];
  /** Gelöste Rätsel und ihre Sterne (1 bis 3) */
  stars: Record<string, number>;
  /** Zuletzt gespieltes Rätsel (damit im Endlos-Modus nicht dasselbe kommt) */
  last?: string;
  voice: boolean;
}

const KEY = 'findus-welt.v1';

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : null;
    const worlds = Array.isArray(data?.worlds) ? data.worlds.map(sanitize).filter(Boolean) : [];
    return {
      worlds: worlds.length ? worlds : [sampleWorld()],
      stars: data?.stars && typeof data.stars === 'object' ? data.stars : {},
      last: typeof data?.last === 'string' ? data.last : undefined,
      voice: data?.voice !== false,
    };
  } catch {
    return { worlds: [sampleWorld()], stars: {}, voice: true };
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
  store.last = levelId;
  save();
}

export const solvedIds = () => Object.keys(store.stars);
