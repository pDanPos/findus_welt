import * as THREE from 'three';
import { isSolid } from '../world/elements';
import { cell, height, width, type WorldMap } from '../world/world';
import { seeded } from './materials';
import { S } from './models';

export type DayTime = 'tag' | 'abend' | 'nacht';
export type Weather = 'sonne' | 'regen' | 'schnee';

interface Look {
  sky: string;
  hemi: number;
  hemiColor: string;
  sun: number;
  sunColor: string;
  stars: number;
  lamps: number;
}

const TIMES: Record<DayTime, Look> = {
  tag: { sky: '#9fd7ff', hemi: 1.4, hemiColor: '#ffffff', sun: 2.2, sunColor: '#fff4dc', stars: 0, lamps: 0 },
  abend: { sky: '#f3a26c', hemi: 0.95, hemiColor: '#ffd9b0', sun: 1.5, sunColor: '#ffad6b', stars: 0.15, lamps: 0.8 },
  nacht: { sky: '#0d1634', hemi: 0.55, hemiColor: '#8fa6ff', sun: 0.4, sunColor: '#a9bcff', stars: 1, lamps: 1 },
};

/** Wolkengrau, in das der Himmel bei Regen und Schnee übergeht */
const CLOUDS: Record<Weather, { color: string; mix: number; light: number }> = {
  sonne: { color: '#ffffff', mix: 0, light: 1 },
  regen: { color: '#7f8b97', mix: 0.6, light: 0.6 },
  schnee: { color: '#c7d0da', mix: 0.5, light: 0.8 },
};

const RAIN = 800;
const SNOW = 900;
const BOX = { w: 26, h: 14 };
const MAX_LAMP_LIGHTS = 6;

/**
 * Tageszeit und Wetter der 3D-Welt: Himmel, Licht, Sterne und Mond, leuchtende Laternen
 * und Fenster, Regen mit Pfützen und Schnee, der liegen bleibt. Alles geht sanft ineinander über.
 */
export class Atmosphere {
  time: DayTime = 'tag';
  weather: Weather = 'sonne';
  private cur = { ...TIMES.tag, mix: 0, light: 1, rain: 0, snow: 0, puddles: 0, cover: 0 };
  private sky = new THREE.Color();
  private stars: THREE.Points;
  private moon: THREE.Mesh;
  private halos: THREE.Sprite[] = [];
  private lampLights: THREE.PointLight[] = [];
  private windowMat = new THREE.MeshLambertMaterial({ color: '#a8d8ff', emissive: '#ffc95e', emissiveIntensity: 0 });
  private rain: THREE.LineSegments;
  private snow: THREE.Points;
  private snowSeed: Float32Array;
  private puddleMat = new THREE.MeshLambertMaterial({ color: '#6f8fad', transparent: true, opacity: 0, depthWrite: false });
  private puddleList: { x: number; y: number; rx: number; ry: number }[] = [];
  private coverMat = new THREE.MeshLambertMaterial({ color: '#f7fbff', transparent: true, opacity: 0, depthWrite: false });

  constructor(
    private scene: THREE.Scene,
    private hemi: THREE.HemisphereLight,
    private sun: THREE.DirectionalLight,
    private world: WorldMap,
  ) {
    const w = width(world) * S;
    const h = height(world) * S;
    const mid = new THREE.Vector3(w / 2, 0, h / 2);

    // Sterne und Mond
    const pts: number[] = [];
    for (let k = 0; k < 500; k++) {
      const a = Math.random() * Math.PI * 2;
      const up = 0.12 + Math.random() * 0.88;
      const r = 130;
      pts.push(mid.x + Math.cos(a) * r * Math.sqrt(1 - up * up), r * up, mid.z + Math.sin(a) * r * Math.sqrt(1 - up * up));
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0, depthWrite: false }));
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff6d8', fog: false, transparent: true, opacity: 0 }));
    this.moon.position.set(mid.x - 60, 70, mid.z - 80);
    this.stars.visible = this.moon.visible = false;
    scene.add(this.stars, this.moon);

    // Laternen: Lichtschein (und für die ersten paar ein echtes Licht), Fenster leuchten warm
    const lamps: THREE.Vector3[] = [];
    const halo = haloTexture();
    scene.traverse((o) => {
      if (o.userData.lamp) {
        const p = new THREE.Vector3();
        o.getWorldPosition(p);
        lamps.push(p);
      }
      if (o.userData.window) (o as THREE.Mesh).material = this.windowMat;
    });
    for (const p of lamps) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: '#ffd36b', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.scale.setScalar(2.4);
      s.position.copy(p);
      this.halos.push(s);
      scene.add(s);
    }
    for (const p of lamps.slice(0, MAX_LAMP_LIGHTS)) {
      const l = new THREE.PointLight('#ffcf70', 0, 7, 1.6);
      l.position.copy(p).add(new THREE.Vector3(0, -0.2, 0));
      this.lampLights.push(l);
      scene.add(l);
    }

    // Regen: kurze Striche in einem Kasten um Findus herum
    const rp = new Float32Array(RAIN * 6);
    for (let k = 0; k < RAIN; k++) {
      const x = (Math.random() - 0.5) * BOX.w;
      const y = Math.random() * BOX.h;
      const z = (Math.random() - 0.5) * BOX.w;
      rp.set([x, y, z, x + 0.03, y - 0.45, z], k * 6);
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#d8e6f5', transparent: true, opacity: 0 }));
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    scene.add(this.rain);

    // Schnee: Flocken, die langsam herabtrudeln
    const fp = new Float32Array(SNOW * 3);
    this.snowSeed = new Float32Array(SNOW);
    for (let k = 0; k < SNOW; k++) {
      fp.set([(Math.random() - 0.5) * BOX.w, Math.random() * BOX.h, (Math.random() - 0.5) * BOX.w], k * 3);
      this.snowSeed[k] = Math.random() * 10;
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    this.snow = new THREE.Points(fg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.09, map: haloTexture(), alphaTest: 0.05, transparent: true, opacity: 0, depthWrite: false }));
    this.snow.frustumCulled = false;
    this.snow.visible = false;
    scene.add(this.snow);

    // Pfützen auf Wegen und ein paar Wiesenstücken
    const pg = new THREE.CircleGeometry(0.5, 20);
    for (let y = 0; y < height(world); y++)
      for (let x = 0; x < width(world); x++) {
        const c = cell(world, x, y);
        if (isSolid(c)) continue;
        const chance = c === 'D' ? 0.38 : c === '.' ? 0.08 : 0;
        if (seeded(x, y, 31) >= chance) continue;
        const px = x + 0.3 + seeded(x, y, 32) * 0.4;
        const py = y + 0.3 + seeded(x, y, 33) * 0.4;
        const rx = 0.28 + seeded(x, y, 34) * 0.14;
        const ry = rx * (0.6 + seeded(x, y, 35) * 0.3);
        const m = new THREE.Mesh(pg, this.puddleMat);
        m.rotation.x = -Math.PI / 2;
        m.scale.set(rx * 2 * S * 0.5 * 2, ry * 2 * S * 0.5 * 2, 1);
        m.position.set(px * S, 0.018, py * S);
        m.receiveShadow = true;
        m.renderOrder = 1;
        scene.add(m);
        this.puddleList.push({ x: px, y: py, rx, ry });
      }

    // Schneedecke über der Welt und der Landschaft
    const cover = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), this.coverMat);
    cover.rotation.x = -Math.PI / 2;
    cover.position.set(mid.x, 0.03, mid.z);
    cover.receiveShadow = true;
    cover.renderOrder = 2;
    scene.add(cover);
  }

  /** Steht dieser Punkt (Feld-Koordinaten) in einer Pfütze? */
  puddleAt(x: number, y: number): boolean {
    if (this.cur.puddles < 0.4) return false;
    return this.puddleList.some((p) => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1);
  }

  get night() {
    return this.time === 'nacht';
  }

  /** Sofort umschalten (beim Start), sonst geht es sanft über */
  jump() {
    const t = TIMES[this.time];
    const c = CLOUDS[this.weather];
    Object.assign(this.cur, t, { mix: c.mix, light: c.light, rain: this.weather === 'regen' ? 1 : 0, snow: this.weather === 'schnee' ? 1 : 0 });
    this.cur.puddles = this.weather === 'regen' ? 1 : 0;
    this.cur.cover = this.weather === 'schnee' ? 1 : 0;
    this.apply();
  }

  update(dt: number, center: THREE.Vector3) {
    const t = TIMES[this.time];
    const c = CLOUDS[this.weather];
    const ease = 1 - Math.exp(-dt * 1.5);
    const cur = this.cur;
    for (const k of ['hemi', 'sun', 'stars', 'lamps'] as const) cur[k] += (t[k] - cur[k]) * ease;
    cur.mix += (c.mix - cur.mix) * ease;
    cur.light += (c.light - cur.light) * ease;
    cur.rain += ((this.weather === 'regen' ? 1 : 0) - cur.rain) * ease;
    cur.snow += ((this.weather === 'schnee' ? 1 : 0) - cur.snow) * ease;
    // Pfützen füllen sich langsam und trocknen noch langsamer; Schnee bleibt eine Weile liegen
    cur.puddles = this.weather === 'regen' ? Math.min(1, cur.puddles + dt / 5) : Math.max(0, cur.puddles - dt / 14);
    cur.cover = this.weather === 'schnee' ? Math.min(1, cur.cover + dt / 9) : Math.max(0, cur.cover - dt / 7);
    this.lerpColor('sky', t.sky, ease);
    this.lerpColor('hemiColor', t.hemiColor, ease);
    this.lerpColor('sunColor', t.sunColor, ease);
    this.apply();

    // Niederschlag wandert mit Findus mit
    const snap = (v: number) => Math.round(v / 2) * 2;
    if (this.rain.visible) {
      this.rain.position.set(snap(center.x), 0, snap(center.z));
      const p = this.rain.geometry.getAttribute('position') as THREE.BufferAttribute;
      const a = p.array as Float32Array;
      for (let k = 0; k < RAIN; k++) {
        let y = a[k * 6 + 1] - dt * 16;
        if (y < 0) y += BOX.h;
        a[k * 6 + 1] = y;
        a[k * 6 + 4] = y - 0.45;
      }
      p.needsUpdate = true;
    }
    if (this.snow.visible) {
      this.snow.position.set(snap(center.x), 0, snap(center.z));
      const p = this.snow.geometry.getAttribute('position') as THREE.BufferAttribute;
      const a = p.array as Float32Array;
      for (let k = 0; k < SNOW; k++) {
        const s = this.snowSeed[k];
        let y = a[k * 3 + 1] - dt * (0.8 + (s % 1) * 0.6);
        if (y < 0) y += BOX.h;
        a[k * 3 + 1] = y;
        a[k * 3] += Math.sin(y * 1.3 + s) * dt * 0.4;
        a[k * 3 + 2] += Math.cos(y * 1.1 + s) * dt * 0.3;
      }
      p.needsUpdate = true;
    }
  }

  private colors = { sky: new THREE.Color(TIMES.tag.sky), hemiColor: new THREE.Color('#ffffff'), sunColor: new THREE.Color(TIMES.tag.sunColor) };
  private lerpColor(k: 'sky' | 'hemiColor' | 'sunColor', to: string, ease: number) {
    this.colors[k].lerp(new THREE.Color(to), ease);
  }

  private apply() {
    const cur = this.cur;
    this.sky.copy(this.colors.sky).lerp(new THREE.Color(CLOUDS[this.weather].color).multiplyScalar(Math.max(0.25, cur.hemi / 1.4)), cur.mix);
    this.scene.background = this.sky;
    (this.scene.fog as THREE.Fog).color.copy(this.sky);
    this.hemi.intensity = cur.hemi * (0.7 + 0.3 * cur.light);
    this.hemi.color.copy(this.colors.hemiColor);
    this.sun.intensity = cur.sun * cur.light;
    this.sun.color.copy(this.colors.sunColor);

    const starOp = cur.stars * (1 - cur.mix);
    (this.stars.material as THREE.PointsMaterial).opacity = starOp;
    (this.moon.material as THREE.MeshBasicMaterial).opacity = starOp;
    this.stars.visible = this.moon.visible = starOp > 0.01;
    for (const h of this.halos) {
      (h.material as THREE.SpriteMaterial).opacity = cur.lamps * 0.85;
      h.visible = cur.lamps > 0.01;
    }
    for (const l of this.lampLights) l.intensity = cur.lamps * 9;
    this.windowMat.emissiveIntensity = cur.lamps * 0.9;

    (this.rain.material as THREE.LineBasicMaterial).opacity = cur.rain * 0.55;
    this.rain.visible = cur.rain > 0.02;
    (this.snow.material as THREE.PointsMaterial).opacity = cur.snow * 0.95;
    this.snow.visible = cur.snow > 0.02;
    this.puddleMat.opacity = cur.puddles * 0.75;
    this.coverMat.opacity = cur.cover * 0.8;
  }

  dispose() {
    this.windowMat.dispose();
    this.puddleMat.dispose();
    this.coverMat.dispose();
  }
}

function haloTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.3, 'rgba(255,255,255,0.5)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
