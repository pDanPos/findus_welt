import * as THREE from 'three';
import { isElement } from '../world/elements';
import { blocked, cell, turnAt, height, pickSpawn, slide, width, type Pos, type WorldMap } from '../world/world';
import { createFindus, type Findus } from './findus';
import { at, mesh, seeded } from './materials';
import { buildElement, S } from './models';
import { angleDiff, steer, type Stick } from '../world/steer';
import { cameraOffset, clampZoom } from '../world/zoom';
import { scare, SPEC, spawnAnimals, stepAnimal, type Animal } from '../world/animals';
import type { AnimalKind } from '../world/elements';
import { sound } from '../lib/sound';
import { Atmosphere, type DayTime, type Weather } from './atmosphere';
import { createBone } from './bones';
import { createFunki, createSpark } from './friends';
import { pushOut } from '../world/collision';
import { createAnimal, type AnimalModel } from './animals';

export type { Stick as Input } from '../world/steer';

interface Marker {
  tile: Pos;
  group: THREE.Group;
  born: number;
}

/** Wie viele „?“ höchstens gleichzeitig in der Welt sind, und wie oft ein neues kommt */
const MAX_MARKERS = 3;
const SPAWN_EVERY = 5;
const SPEED = 2.1; // Felder pro Sekunde
const RADIUS = 0.32; // Findus in Feldern

function questionTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffd23f';
  g.beginPath();
  g.arc(64, 64, 58, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 8;
  g.strokeStyle = '#e09a00';
  g.stroke();
  g.fillStyle = '#5a3a00';
  g.font = 'bold 92px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('?', 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Die 3D-Welt zum Durchlaufen: baut die Karte aus Bausteinen, bewegt Findus,
 * lässt immer wieder „?“ erscheinen und meldet, wenn Findus in eins hineinläuft.
 */
export class WalkScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
  private findus: Findus;
  private markers: Marker[] = [];
  private qTex = questionTexture();
  private clock = new THREE.Timer();
  private raf = 0;
  private time = 0;
  private lastSpawn = -2.5;
  private paused = false;
  private pos: Pos;
  private heading = Math.PI; // schaut nach „oben“ auf der Karte
  /** Blickrichtung der Kamera; folgt Findus langsam, damit der Joystick sich nicht unter dem Finger verdreht */
  private camYaw = Math.PI;
  private camPos = new THREE.Vector3();
  private animals: { a: Animal; model: AnimalModel }[] = [];
  private water: THREE.Mesh[] = [];
  private ro: ResizeObserver;
  private hemi!: THREE.HemisphereLight;
  private sun!: THREE.DirectionalLight;
  private atmo: Atmosphere;
  /** Findus ist beschäftigt (buddelt) und läuft so lange nicht */
  private busy = 0;
  private wet = false;
  private splashes: { m: THREE.Mesh; t: number }[] = [];
  /** Bauern in der Welt (drehen sich zu Findus und winken) */
  private farmers: { g: THREE.Object3D; x: number; y: number; arms: THREE.Object3D[]; wave: number }[] = [];
  private funkis: { model: ReturnType<typeof createFunki>; home: Pos; x: number; y: number; h: number; happy: number }[] = [];
  private sparks: { g: THREE.Group; x: number; y: number }[] = [];
  private churches: Pos[] = [];
  private bellAt = -99;
  private tile = '';
  input: Stick = { x: 0, y: 0 };

  constructor(
    private canvas: HTMLCanvasElement,
    private world: WorldMap,
    private onQuestion: () => void,
    private onStep?: () => void,
    /** Ein Tier wurde in ein Gehege getrieben (true) oder ist herausgelaufen (false) */
    private onHerd?: (kind: AnimalKind, penned: boolean) => void,
    sky: { time: DayTime; weather: Weather } = { time: 'tag', weather: 'sonne' },
    private hooks: {
      /** Findus betritt ein neues Feld */
      onTile?: (x: number, y: number, cell: string) => void;
      /** Ein Licht von Funki eingesammelt; `left` = wie viele noch fehlen */
      onSpark?: (left: number) => void;
      /** Findus ist in eine Pfütze gesprungen */
      onSplash?: () => void;
    } = {},
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.pos = { x: world.start.x + 0.5, y: world.start.y + 0.5 };
    this.heading = this.bestHeading();
    this.camYaw = this.heading;

    this.buildWorld();
    this.findFriends();
    (world.bones ?? []).forEach(([x, y], k) => this.scene.add(createBone(x, y, k)));
    this.atmo = new Atmosphere(this.scene, this.hemi, this.sun, world);
    this.atmo.time = sky.time;
    this.atmo.weather = sky.weather;
    this.atmo.jump();
    for (const a of spawnAnimals(world)) {
      const model = createAnimal(a.kind);
      this.scene.add(model.root);
      this.animals.push({ a, model });
    }
    this.placeAnimals();
    this.findus = createFindus();
    this.scene.add(this.findus.root);
    this.place();
    this.camPos.copy(this.cameraTarget());

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
    this.loop();
  }

  /** Startblick in die Richtung mit dem meisten Platz */
  private bestHeading(): number {
    const { x, y } = this.world.start;
    let best = Math.PI;
    let room = -1;
    for (const [h, dx, dy] of [
      [Math.PI, 0, -1],
      [0, 0, 1],
      [Math.PI / 2, 1, 0],
      [-Math.PI / 2, -1, 0],
    ]) {
      let n = 0;
      while (n < 6 && !this.blockedAt(x + dx * (n + 1), y + dy * (n + 1))) n++;
      if (n > room) {
        room = n;
        best = h;
      }
    }
    return best;
  }

  private blockedAt(x: number, y: number) {
    return blocked(this.world, x, y);
  }

  private buildWorld() {
    const w = width(this.world);
    const h = height(this.world);
    const sky = new THREE.Color('#9fd7ff');
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog(sky, 28, 70);

    this.hemi = new THREE.HemisphereLight('#ffffff', '#6b8f4e', 1.4);
    this.scene.add(this.hemi);
    const sun = new THREE.DirectionalLight('#fff4dc', 2.2);
    this.sun = sun;
    sun.position.set(w * S * 0.3 - 14, 30, h * S * 0.3 - 18);
    sun.target.position.set((w * S) / 2, 0, (h * S) / 2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const half = Math.max(w, h) * S * 0.75;
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 120 });
    sun.shadow.bias = -0.0008;
    this.scene.add(sun, sun.target);

    // Wiese der Welt (mit leicht wechselnden Grüntönen) und Landschaft drumherum
    const ground = new THREE.PlaneGeometry(w * S, h * S, w, h).toNonIndexed();
    const colors: number[] = [];
    const pos = ground.getAttribute('position');
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i += 6) {
      const tx = Math.floor((pos.getX(i) + (w * S) / 2) / S);
      const ty = Math.floor((-pos.getY(i) + (h * S) / 2) / S);
      tmp.set('#7cc35a').offsetHSL(0, 0, (seeded(tx, ty, 99) - 0.5) * 0.05);
      for (let k = 0; k < 6; k++) colors.push(tmp.r, tmp.g, tmp.b);
    }
    ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const grass = new THREE.Mesh(ground, new THREE.MeshLambertMaterial({ vertexColors: true }));
    grass.rotation.x = -Math.PI / 2;
    grass.position.set((w * S) / 2, 0, (h * S) / 2);
    grass.receiveShadow = true;
    this.scene.add(grass);

    const outside = mesh(new THREE.PlaneGeometry(400, 400), '#6aad4c', { shadow: false });
    outside.rotation.x = -Math.PI / 2;
    outside.position.set((w * S) / 2, -0.02, (h * S) / 2);
    this.scene.add(outside);

    // Sanfte Hügel am Horizont (Appenzeller Land)
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      const d = Math.max(w, h) * S * 0.9 + 12 + seeded(k, 1) * 10;
      const hill = mesh(new THREE.SphereGeometry(10 + seeded(k, 2) * 8, 16, 10), k % 2 ? '#79b85a' : '#6fae52', { shadow: false });
      hill.scale.y = 0.45;
      this.scene.add(at(hill, (w * S) / 2 + Math.cos(a) * d, -2, (h * S) / 2 + Math.sin(a) * d));
    }
    // Niedriger Holzzaun als Rand der Welt
    const fence = new THREE.Group();
    const rail = (x: number, z: number, lx: number, lz: number) => {
      for (const y of [0.3, 0.6]) fence.add(at(mesh(new THREE.BoxGeometry(lx, 0.07, lz), '#a0703c', { shadow: false }), x, y, z));
    };
    rail((w * S) / 2, -0.15, w * S, 0.07);
    rail((w * S) / 2, h * S + 0.15, w * S, 0.07);
    rail(-0.15, (h * S) / 2, 0.07, h * S);
    rail(w * S + 0.15, (h * S) / 2, 0.07, h * S);
    this.scene.add(fence);

    const ctx = { x: 0, y: 0, turn: 0, at: (x: number, y: number) => cell(this.world, x, y) };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const c = cell(this.world, x, y);
        if (!isElement(c)) continue;
        const o = buildElement(c, { ...ctx, x, y, turn: turnAt(this.world, x, y) });
        if (!o) continue;
        o.position.x += (x + 0.5) * S;
        o.position.z += (y + 0.5) * S;
        this.scene.add(o);
        o.traverse((m) => {
          if (m.userData.water) this.water.push(m as THREE.Mesh);
        });
      }
    }
  }

  private findFriends() {
    this.scene.traverse((o) => {
      if (o.userData.npc === 'S') {
        const arms: THREE.Object3D[] = [];
        o.traverse((m) => m.userData.arm && arms.push(m));
        this.farmers.push({ g: o, x: o.position.x / S, y: o.position.z / S, arms, wave: 0 });
      }
      if (o.userData.church) this.churches.push({ x: o.position.x / S, y: o.position.z / S });
    });
    this.world.rows.forEach((r, y) =>
      [...r].forEach((c, x) => {
        if (c !== 'f') return;
        const model = createFunki();
        this.scene.add(model.root);
        this.funkis.push({ model, home: { x: x + 0.5, y: y + 0.5 }, x: x + 0.5, y: y + 0.5, h: 1.3, happy: 0 });
      }),
    );
  }

  /** Steht Findus bei einem Freund? 'S' = Bauer, 'f' = Funki */
  friendNear(): 'S' | 'f' | null {
    if (this.paused) return null;
    if (this.farmers.some((f) => this.dist(f) < 1.4)) return 'S';
    if (this.funkis.some((f) => this.dist(f) < 1.4)) return 'f';
    return null;
  }

  /** Der Bauer winkt bzw. Funki dreht sich vor Freude */
  cheer(who: 'S' | 'f') {
    if (who === 'S') for (const f of this.farmers) f.wave = 2.2;
    else for (const f of this.funkis) f.happy = 1.6;
  }

  /** Funki hat Lichter verloren: n Funken in der Welt verteilen. Funki fliegt Findus hinterher. */
  startSparks(n = 3): number {
    for (const s of this.sparks) this.scene.remove(s.g);
    this.sparks = [];
    for (let k = 0; k < n; k++) {
      const tile = pickSpawn(this.world, this.pos, [...this.sparks, ...this.markers.map((m) => m.tile)].map((p) => ({ x: Math.floor(p.x), y: Math.floor(p.y) })), Math.random);
      if (!tile) break;
      const g = createSpark();
      g.position.set((tile.x + 0.5) * S, 0, (tile.y + 0.5) * S);
      this.scene.add(g);
      this.sparks.push({ g, x: tile.x + 0.5, y: tile.y + 0.5 });
    }
    return this.sparks.length;
  }

  /** Richtung zum nächsten Funken (wie beim „?“) */
  nearestSpark(): { angle: number; dist: number } | null {
    return this.nearestOf(this.sparks.map((s) => ({ x: s.x, y: s.y })));
  }

  private updateFriends(dt: number) {
    for (const f of this.farmers) {
      const d = this.dist(f);
      if (d < 3.5) {
        const want = Math.atan2(this.pos.x - f.x, this.pos.y - f.y);
        f.g.rotation.y += angleDiff(f.g.rotation.y, want) * Math.min(1, dt * 3);
      }
      f.wave = Math.max(0, f.wave - dt);
      for (const arm of f.arms) {
        const s = arm.userData.arm as number;
        arm.rotation.z = s > 0 && f.wave > 0 ? 2.6 + Math.sin(f.wave * 12) * 0.35 : s * 0.12;
      }
    }
    for (const f of this.funkis) {
      // Mit offenen Lichtern fliegt Funki neben Findus her, sonst schwebt er zu Hause
      const follow = this.sparks.length > 0;
      const target = follow ? { x: this.pos.x + Math.sin(this.heading + 2.2) * 0.9, y: this.pos.y + Math.cos(this.heading + 2.2) * 0.9 } : f.home;
      const k = Math.min(1, dt * (follow ? 2 : 0.8));
      f.x += (target.x - f.x) * k;
      f.y += (target.y - f.y) * k;
      f.happy = Math.max(0, f.happy - dt);
      f.model.root.position.set(f.x * S, f.h, f.y * S);
      const look = Math.atan2(this.pos.x - f.x, this.pos.y - f.y);
      f.model.root.rotation.y += angleDiff(f.model.root.rotation.y, look) * Math.min(1, dt * 4);
      f.model.update(dt, f.happy > 0 ? 1 : 0);
    }
    for (const s of this.sparks) {
      s.g.children[0].rotation.y += dt * 2;
      s.g.children[0].position.y = 0.9 + Math.sin(this.time * 3 + s.x) * 0.12;
    }
    if (!this.paused) {
      const got = this.sparks.find((s) => this.dist(s) < 0.6);
      if (got) {
        this.scene.remove(got.g);
        this.sparks = this.sparks.filter((s) => s !== got);
        sound.spark();
        this.hooks.onSpark?.(this.sparks.length);
        if (!this.sparks.length) for (const f of this.funkis) f.happy = 2;
      }
      // Kirchenglocke läutet, wenn Findus vorbeikommt
      if (this.churches.some((c) => this.dist(c) < 2.2) && this.time - this.bellAt > 20) {
        this.bellAt = this.time;
        sound.bell();
      }
      const tx = Math.floor(this.pos.x);
      const ty = Math.floor(this.pos.y);
      if (`${tx},${ty}` !== this.tile) {
        this.tile = `${tx},${ty}`;
        this.hooks.onTile?.(tx, ty, cell(this.world, tx, ty));
      }
    }
  }

  private placeAnimals() {
    for (const { a, model } of this.animals) {
      model.root.position.set(a.x * S, 0, a.y * S);
      model.root.rotation.y = a.heading;
    }
  }

  private resize() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.renderer.setSize(r.width, r.height, false);
    this.camera.aspect = r.width / r.height;
    this.camera.updateProjectionMatrix();
  }

  private place() {
    this.findus.root.position.x = this.pos.x * S;
    this.findus.root.position.z = this.pos.y * S;
    this.findus.root.rotation.y = this.heading;
  }

  /** 1 = normal, größer = weiter weg (Überblick), kleiner = näher dran */
  private zoomLevel = 1;
  get zoom() {
    return this.zoomLevel;
  }
  set zoom(z: number) {
    this.zoomLevel = clampZoom(z);
    const fog = this.scene.fog as THREE.Fog;
    fog.near = 28 * Math.max(1, this.zoomLevel);
    fog.far = 70 * Math.max(1, this.zoomLevel);
    this.camera.far = 200 * Math.max(1, this.zoomLevel);
    this.camera.updateProjectionMatrix();
  }

  private cameraTarget(): THREE.Vector3 {
    const { back, height } = cameraOffset(this.zoomLevel);
    return new THREE.Vector3(this.pos.x * S - Math.sin(this.camYaw) * back, height, this.pos.y * S - Math.cos(this.camYaw) * back);
  }

  private spawn() {
    const tile = pickSpawn(
      this.world,
      this.pos,
      this.markers.map((m) => m.tile),
      Math.random,
      this.heading,
    );
    if (!tile) return;
    const group = new THREE.Group();
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.qTex, depthWrite: false }));
    sprite.scale.setScalar(1.1);
    sprite.position.y = 1.3;
    group.add(sprite);
    const ring = mesh(new THREE.RingGeometry(0.45, 0.62, 24), '#ffd23f', { glow: true });
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    group.add(ring);
    const beam = mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), '#fff2b3', { opacity: 0.5 });
    beam.position.y = 0.6;
    group.add(beam);
    group.position.set((tile.x + 0.5) * S, 0, (tile.y + 0.5) * S);
    group.scale.setScalar(0.01);
    this.scene.add(group);
    this.markers.push({ tile, group, born: this.time });
  }

  private removeMarker(m: Marker) {
    this.scene.remove(m.group);
    m.group.traverse((o) => {
      if ((o as THREE.Sprite).isSprite) ((o as THREE.Sprite).material as THREE.Material).dispose();
    });
    this.markers = this.markers.filter((x) => x !== m);
  }

  private stepAcc = 0;
  private update(dt: number) {
    this.time += dt;
    const i = this.input;
    if (this.busy > 0) this.busy -= dt;
    if (!this.paused) {
      const prev = this.heading;
      const st = steer(this.heading, this.camYaw, this.busy > 0 ? { x: 0, y: 0 } : i, dt);
      this.heading = st.heading;
      const move = st.speed;
      const turn = Math.abs(angleDiff(prev, this.heading)) > 1e-4;
      // Kamera dreht sich gemächlich hinter Findus, wenn er vom Betrachter weg läuft.
      // Läuft er zur Seite, bleibt sie fast stehen, sonst würde Findus beim Seitwärtsziehen im Kreis laufen.
      const len = Math.hypot(i.x, i.y);
      const ahead = len > 0 ? Math.max(0.12, i.y / len) : 0;
      if (move > 0.05) this.camYaw += angleDiff(this.camYaw, this.heading) * Math.min(1, dt * 1.4 * move * ahead);
      if (move) {
        const to = { x: this.pos.x + Math.sin(this.heading) * move * SPEED * dt, y: this.pos.y + Math.cos(this.heading) * move * SPEED * dt };
        this.pos = slide(this.world, this.pos, to, RADIUS);
        // Tiere sind im Weg: Findus wird sanft zur Seite geschoben
        for (const { a } of this.animals) {
          const r = SPEC[a.kind].radius + RADIUS;
          const dx = this.pos.x - a.x;
          const dy = this.pos.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d < r && d > 1e-6) {
            const out = pushOut((x, y) => cell(this.world, x, y), a.x + (dx / d) * r, a.y + (dy / d) * r, RADIUS, (x, y) => turnAt(this.world, x, y));
            this.pos = { x: out.x, y: out.y };
          }
        }
        // In eine Pfütze getreten: Platsch!
        const wet = this.atmo.puddleAt(this.pos.x, this.pos.y);
        if (wet && !this.wet) this.splash();
        this.wet = wet;
        this.stepAcc += dt;
        if (this.stepAcc > 0.28) {
          this.stepAcc = 0;
          this.onStep?.();
        }
      }
      this.findus.update(dt, move || (turn ? 0.5 : 0));
      this.place();

      if (this.markers.length < MAX_MARKERS && this.time - this.lastSpawn > SPAWN_EVERY) {
        this.lastSpawn = this.time;
        this.spawn();
      }
      for (const m of this.markers) {
        if (Math.hypot(m.tile.x + 0.5 - this.pos.x, m.tile.y + 0.5 - this.pos.y) < 0.6) {
          this.removeMarker(m);
          this.paused = true;
          this.onQuestion();
          break;
        }
      }
    }
    for (const m of this.markers) {
      const age = this.time - m.born;
      const s = Math.min(1, age * 2.5);
      m.group.scale.setScalar(s < 1 ? s * (1.2 - 0.2 * s) : 1);
      m.group.children[0].position.y = 1.3 + Math.sin(this.time * 2.5 + m.tile.x) * 0.15;
    }
    for (const { a, model } of this.animals) {
      if (!this.paused) {
        const others = [
          { x: this.pos.x, y: this.pos.y, r: RADIUS },
          ...this.animals.filter((o) => o.a !== a).map((o) => ({ x: o.a.x, y: o.a.y, r: SPEC[o.a.kind].radius })),
        ];
        a.asleep = a.kind === 'J' && this.atmo.night;
        const e = stepAnimal(a, this.world, dt, others, Math.random, this.pos);
        if (e) this.onHerd?.(a.kind, e === 'penned');
      }
      model.update(dt, a.moving && !this.paused, a.asleep);
    }
    this.placeAnimals();
    for (const sp of this.splashes) {
      sp.t += dt;
      const k = sp.t / 0.6;
      sp.m.scale.setScalar(0.3 + k * 1.6);
      (sp.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.8 * (1 - k));
      if (k >= 1) {
        this.scene.remove(sp.m);
        (sp.m.material as THREE.Material).dispose();
      }
    }
    this.splashes = this.splashes.filter((sp) => sp.t < 0.6);
    this.updateFriends(dt);
    this.atmo.update(dt, this.findus.root.position);

    const target = this.cameraTarget();
    this.camPos.lerp(target, 1 - Math.exp(-dt * 4));
    this.camera.position.copy(this.camPos);
    const ahead = cameraOffset(this.zoomLevel).ahead;
    this.camera.lookAt(this.pos.x * S + Math.sin(this.camYaw) * ahead, 0.9, this.pos.y * S + Math.cos(this.camYaw) * ahead);
  }

  private loop = () => {
    this.clock.update();
    const dt = Math.min(0.05, this.clock.getDelta());
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame(this.loop);
  };

  /** Nach dem Mini-Game weiterlaufen */
  resume() {
    this.paused = false;
    this.input = { x: 0, y: 0 };
    this.lastSpawn = this.time;
    this.clock.update();
  }

  /** Findus bellt. Gibt zurück, welche Tierarten in der Nähe waren. */
  bark(): AnimalKind[] {
    this.findus.jump();
    for (const f of this.funkis) if (this.dist(f) < 3) f.happy = 1;
    if (this.atmo.puddleAt(this.pos.x, this.pos.y)) setTimeout(() => this.splash(), 450);
    // Tiere in der Nähe erschrecken: jedes Tier sagt einmal etwas
    const said = new Set<AnimalKind>();
    for (const { a } of [...this.animals].sort((p, q) => this.dist(p.a) - this.dist(q.a))) {
      if (!scare(a, this.pos) || said.has(a.kind) || a.asleep) continue;
      said.add(a.kind);
      const delay = 250 + said.size * 220;
      setTimeout(() => sound.animal(a.kind), delay);
    }
    return [...said];
  }

  private dist(a: Pos) {
    return Math.hypot(a.x - this.pos.x, a.y - this.pos.y);
  }

  private splash() {
    sound.splash();
    this.hooks.onSplash?.();
    const m = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.4, 24), new THREE.MeshBasicMaterial({ color: '#e6f2ff', transparent: true, opacity: 0.8, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(this.pos.x * S, 0.05, this.pos.y * S);
    this.scene.add(m);
    this.splashes.push({ m, t: 0 });
  }

  /** Findus buddelt nach einem gelösten Rätsel einen Knochen ein. Gibt die Stelle zurück (Feld-Koordinaten). */
  dig(): Pos {
    this.findus.dig();
    this.busy = 1.5;
    const spot = { x: this.pos.x + Math.sin(this.heading) * 0.42, y: this.pos.y + Math.cos(this.heading) * 0.42 };
    setTimeout(() => {
      sound.dig();
      const bone = createBone(spot.x, spot.y, (this.world.bones?.length ?? 0) + 7);
      bone.scale.setScalar(0.01);
      this.scene.add(bone);
      const t0 = performance.now();
      const grow = () => {
        const k = Math.min(1, (performance.now() - t0) / 400);
        bone.scale.setScalar(Math.max(0.01, k * (1.25 - 0.25 * k)));
        if (k < 1) requestAnimationFrame(grow);
      };
      grow();
    }, 900);
    return spot;
  }

  /** Halsband und Hut aus dem Album */
  dress(collar: string, bell: boolean, hat: string) {
    this.findus.dress(collar, bell, hat);
  }

  setTime(t: DayTime) {
    this.atmo.time = t;
  }

  setWeather(w: Weather) {
    this.atmo.weather = w;
  }

  /** Richtung zum nächsten „?“, relativ zur Kamera (0 = geradeaus, positiv = links), und Abstand in Feldern */
  nearestQuestion(): { angle: number; dist: number } | null {
    return this.nearestOf(this.markers.map((m) => ({ x: m.tile.x + 0.5, y: m.tile.y + 0.5 })));
  }

  private nearestOf(list: Pos[]): { angle: number; dist: number } | null {
    let best: { angle: number; dist: number } | null = null;
    for (const m of list) {
      const dx = m.x - this.pos.x;
      const dy = m.y - this.pos.y;
      const dist = Math.hypot(dx, dy);
      if (best && dist >= best.dist) continue;
      let angle = Math.atan2(dx, dy) - this.camYaw;
      angle = Math.atan2(Math.sin(angle), Math.cos(angle));
      best = { angle, dist };
    }
    return best;
  }

  /** Für Tests und den Bildschirm: wie viele „?“ gerade da sind */
  get questionCount() {
    return this.markers.length;
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
    });
    this.qTex.dispose();
    this.atmo.dispose();
    this.renderer.dispose();
  }
}
