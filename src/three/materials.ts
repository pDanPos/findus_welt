import * as THREE from 'three';

const cache = new Map<string, THREE.Material>();

/** Matte Farbe (gemeinsam genutzt, damit es auf dem iPad flüssig bleibt) */
export function mat(color: string, opts: { flat?: boolean; glow?: boolean; opacity?: number } = {}): THREE.Material {
  const key = `${color}|${opts.flat ? 1 : 0}|${opts.glow ? 1 : 0}|${opts.opacity ?? 1}`;
  let m = cache.get(key);
  if (!m) {
    if (opts.glow) m = new THREE.MeshBasicMaterial({ color });
    else m = new THREE.MeshLambertMaterial({ color, flatShading: opts.flat ?? false, transparent: opts.opacity !== undefined, opacity: opts.opacity ?? 1 });
    cache.set(key, m);
  }
  return m;
}

/** Ein Körper mit Farbe, wirft und empfängt Schatten */
export function mesh(geo: THREE.BufferGeometry, color: string, opts: { flat?: boolean; glow?: boolean; opacity?: number; shadow?: boolean } = {}): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat(color, opts));
  m.castShadow = opts.shadow !== false && !opts.glow && opts.opacity === undefined;
  m.receiveShadow = !opts.glow;
  return m;
}

export function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T {
  o.position.set(x, y, z);
  return o;
}

/** Feste Zufallszahl pro Feld, damit die Welt beim nächsten Mal gleich aussieht */
export function seeded(x: number, y: number, k = 0): number {
  let h = (x * 374761393 + y * 668265263 + k * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
