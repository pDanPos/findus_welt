import * as THREE from 'three';
import { bridgeUpDown, CONNECTS, gateAcross, isWater, type ElementId } from '../world/elements';
import { at, mesh, seeded } from './materials';

/** Kantenlänge eines Feldes in der 3D-Welt */
export const S = 2;

const G = {
  box: (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d),
  cyl: (rt: number, rb: number, h: number, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg),
  ball: (r: number, detail = 0) => new THREE.IcosahedronGeometry(r, detail),
  sphere: (r: number) => new THREE.SphereGeometry(r, 12, 8),
  cone: (r: number, h: number, seg = 8) => new THREE.ConeGeometry(r, h, seg),
};

/** Nachbarn, mit denen sich Mauer und Zaun verbinden: [dx, dy] */
const DIRS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export interface Ctx {
  x: number;
  y: number;
  /** Zeichen des Nachbarfeldes */
  at: (x: number, y: number) => string;
  /** Drehung aus dem Bauplatz: Vierteldrehungen im Uhrzeigersinn (von oben gesehen) */
  turn: number;
}

/** Satteldach als dreieckiges Prisma (First entlang X) */
function roof(width: number, depth: number, height: number, color: string) {
  const shape = new THREE.Shape();
  shape.moveTo(-depth / 2, 0);
  shape.lineTo(depth / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(Math.PI / 2);
  return mesh(geo, color, { flat: true });
}

/** Holzbrücke mit Bogen und Geländer; ohne Drehung führt sie von links nach rechts */
function bridge(upDown: boolean, flat = false) {
  const b = new THREE.Group();
  for (let k = 0; k < 9; k++) {
    const x = -0.9 + k * 0.225;
    const y = flat ? 0.34 : 0.22 + Math.cos((x / 1.0) * (Math.PI / 2)) * 0.18;
    const plank = mesh(G.box(0.2, 0.06, 1.6), k % 2 ? '#b98348' : '#a8743c');
    plank.rotation.z = flat ? 0 : -Math.sin((x / 1.0) * (Math.PI / 2)) * 0.28;
    b.add(at(plank, x, y, 0));
  }
  for (const z of [-0.88, 0.88]) {
    for (const x of [-0.9, 0, 0.9]) b.add(at(mesh(G.box(0.08, 0.6, 0.08), '#7a4a24'), x, 0.45 + (x ? 0 : 0.1), z));
    const rail = mesh(G.box(1.9, 0.07, 0.07), '#8a5a2c');
    b.add(at(rail, 0, 0.8, z));
  }
  if (upDown) b.rotation.y = Math.PI / 2;
  return b;
}

/** Der Bauer in Appenzeller Tracht: rote Weste, gelbe Hosen, schwarzer Hut */
export function farmer() {
  const p = new THREE.Group();
  for (const s of [-1, 1]) {
    p.add(at(mesh(G.cyl(0.07, 0.07, 0.5, 8), '#e8c34a'), s * 0.09, 0.35, 0));
    p.add(at(mesh(G.box(0.12, 0.1, 0.2), '#2f2f35'), s * 0.09, 0.05, 0.03));
  }
  p.add(at(mesh(G.cyl(0.19, 0.17, 0.48, 10), '#ffffff'), 0, 0.82, 0));
  p.add(at(mesh(G.cyl(0.2, 0.18, 0.36, 10), '#c62828'), 0, 0.84, 0));
  for (const [k, y] of [0.76, 0.86, 0.96].entries()) p.add(at(mesh(G.sphere(0.022), '#ffd54f', { shadow: false }), 0, y, 0.19 - k * 0.003));
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.add(at(mesh(G.cyl(0.055, 0.05, 0.42, 8), '#ffffff'), 0, -0.2, 0));
    arm.add(at(mesh(G.sphere(0.06), '#f1c7a0'), 0, -0.44, 0));
    arm.rotation.z = s * 0.12;
    arm.userData.arm = s;
    p.add(at(arm, s * 0.24, 1.04, 0));
  }
  const head = at(new THREE.Group(), 0, 1.24, 0);
  head.add(mesh(G.sphere(0.16), '#f1c7a0'));
  head.add(at(mesh(G.box(0.16, 0.04, 0.04), '#9e9e9e'), 0, -0.04, 0.14));
  for (const s of [-1, 1]) head.add(at(mesh(G.sphere(0.022), '#1d1b1c', { shadow: false }), s * 0.06, 0.03, 0.14));
  head.add(at(mesh(G.cyl(0.24, 0.24, 0.03, 16), '#1d1b1c'), 0, 0.12, 0));
  head.add(at(mesh(G.cyl(0.13, 0.14, 0.18, 12), '#1d1b1c'), 0, 0.22, 0));
  head.add(at(mesh(G.box(0.03, 0.05, 0.04), '#ffd54f'), 0.16, -0.02, 0));
  p.add(head);
  return p;
}

function window_(w: number, h: number) {
  const g = new THREE.Group();
  g.add(mesh(G.box(w + 0.08, h + 0.08, 0.04), '#6b4226'));
  const glass = at(mesh(G.box(w, h, 0.05), '#a8d8ff'), 0, 0, 0.01);
  glass.userData.window = true;
  g.add(glass);
  g.add(at(mesh(G.box(0.03, h, 0.06), '#6b4226'), 0, 0, 0.01));
  return g;
}

const FLOWER_COLORS = ['#ff6b9a', '#ffd23f', '#ffffff', '#b07cff', '#ff8c42', '#ff4d4d'];

/** Baut das 3D-Modell eines Bausteins, Mittelpunkt des Feldes bei (0,0,0) */
export function buildElement(id: ElementId, c: Ctx): THREE.Object3D | null {
  const r = (k: number) => seeded(c.x, c.y, k);
  const g = new THREE.Group();
  // Im Uhrzeigersinn von oben = negative Drehung um die y-Achse (passt zum Bild im Bauplatz)
  const turn = () => (g.rotation.y = -c.turn * (Math.PI / 2));

  switch (id) {
    case '.':
      return null;
    case 'D': {
      const p = mesh(new THREE.PlaneGeometry(S, S), '#d9b98a', { shadow: false });
      p.rotation.x = -Math.PI / 2;
      p.position.y = 0.01;
      for (let k = 0; k < 3; k++) {
        const pebble = mesh(G.ball(0.06), '#b49a74', { flat: true, shadow: false });
        g.add(at(pebble, (r(k) - 0.5) * 1.6, 0.02, (r(k + 5) - 0.5) * 1.6));
      }
      g.add(p);
      return g;
    }
    case 'W':
    case 'X':
    case 'U': {
      const p = mesh(new THREE.PlaneGeometry(S, S), '#3f9fe0', { shadow: false, opacity: 0.92 });
      p.rotation.x = -Math.PI / 2;
      p.position.y = 0.03;
      p.userData.water = true;
      g.add(p);
      // Ufer: Sand an Seiten, wo kein Wasser ist
      for (const [dx, dy] of DIRS) {
        if (isWater(c.at(c.x + dx, c.y + dy))) continue;
        const bank = mesh(G.box(dx ? 0.18 : S, 0.08, dy ? 0.18 : S), '#cdb98b', { shadow: false });
        g.add(at(bank, dx * (S / 2 - 0.09), 0.04, dy * (S / 2 - 0.09)));
      }
      if (id === 'U') {
        const upDown = bridgeUpDown(c.at, c.x, c.y);
        // Mehrere Brückenfelder hintereinander: flach durchgehend statt Buckel auf jedem Feld
        const joined = upDown ? c.at(c.x, c.y - 1) === 'U' || c.at(c.x, c.y + 1) === 'U' : c.at(c.x - 1, c.y) === 'U' || c.at(c.x + 1, c.y) === 'U';
        g.add(bridge(upDown, joined));
      }
      else if (r(3) < 0.35) {
        const pad = mesh(G.cyl(0.22, 0.22, 0.02, 12), '#3e9b4f', { shadow: false });
        g.add(at(pad, (r(4) - 0.5) * 1.2, 0.05, (r(5) - 0.5) * 1.2));
      }
      return g;
    }
    case 'T': {
      const s = 0.85 + r(1) * 0.35;
      g.add(at(mesh(G.cyl(0.13, 0.2, 1.1), '#8b5a2b'), 0, 0.55, 0));
      const green = ['#3f9b3a', '#4caf50', '#5aa83a'][Math.floor(r(2) * 3)];
      g.add(at(mesh(G.ball(0.75, 1), green, { flat: true }), 0, 1.55, 0));
      g.add(at(mesh(G.ball(0.5, 1), green, { flat: true }), 0.35, 1.25, 0.2));
      g.add(at(mesh(G.ball(0.48, 1), green, { flat: true }), -0.3, 1.3, -0.25));
      if (r(6) < 0.4) for (let k = 0; k < 3; k++) g.add(at(mesh(G.sphere(0.07), '#e53935'), Math.cos(k * 2.1) * 0.6, 1.3 + k * 0.15, Math.sin(k * 2.1) * 0.6));
      g.scale.setScalar(s);
      g.rotation.y = r(3) * Math.PI * 2;
      return g;
    }
    case 'P': {
      const s = 0.85 + r(1) * 0.4;
      g.add(at(mesh(G.cyl(0.12, 0.16, 0.6), '#7a4a24'), 0, 0.3, 0));
      g.add(at(mesh(G.cone(0.8, 1.0, 8), '#2e7d4f', { flat: true }), 0, 0.95, 0));
      g.add(at(mesh(G.cone(0.62, 0.9, 8), '#2e7d4f', { flat: true }), 0, 1.5, 0));
      g.add(at(mesh(G.cone(0.42, 0.8, 8), '#348a58', { flat: true }), 0, 2.0, 0));
      g.scale.setScalar(s);
      g.rotation.y = r(3) * Math.PI;
      return g;
    }
    case 'B': {
      const green = '#4f9e45';
      g.add(at(mesh(G.ball(0.5, 1), green, { flat: true }), 0, 0.4, 0));
      g.add(at(mesh(G.ball(0.4, 1), green, { flat: true }), 0.4, 0.3, 0.15));
      g.add(at(mesh(G.ball(0.38, 1), '#5cb052', { flat: true }), -0.35, 0.3, -0.2));
      if (r(4) < 0.5) for (let k = 0; k < 4; k++) g.add(at(mesh(G.sphere(0.06), '#ff8fb1'), Math.cos(k * 1.6) * 0.45, 0.55 + (k % 2) * 0.1, Math.sin(k * 1.6) * 0.4));
      g.rotation.y = r(3) * Math.PI * 2;
      return g;
    }
    case 'F': {
      const n = 6 + Math.floor(r(1) * 4);
      for (let k = 0; k < n; k++) {
        const fx = (r(k + 10) - 0.5) * 1.6;
        const fz = (r(k + 30) - 0.5) * 1.6;
        const h = 0.2 + r(k + 50) * 0.15;
        g.add(at(mesh(G.cyl(0.015, 0.015, h, 4), '#3e8e3e', { shadow: false }), fx, h / 2, fz));
        const col = FLOWER_COLORS[Math.floor(r(k + 70) * FLOWER_COLORS.length)];
        const head = mesh(G.cyl(0.08, 0.08, 0.03, 6), col, { shadow: false });
        g.add(at(head, fx, h, fz));
        g.add(at(mesh(G.sphere(0.03), '#ffcc33', { shadow: false }), fx, h + 0.02, fz));
      }
      return g;
    }
    case 'G': {
      for (let k = 0; k < 3; k++) {
        const s = 0.7 + r(k) * 0.6;
        const m = new THREE.Group();
        m.add(at(mesh(G.cyl(0.05, 0.06, 0.18, 8), '#f5f0e6'), 0, 0.09, 0));
        const cap = mesh(new THREE.SphereGeometry(0.14, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#e53935');
        m.add(at(cap, 0, 0.16, 0));
        for (let d = 0; d < 4; d++) m.add(at(mesh(G.sphere(0.022), '#ffffff', { shadow: false }), Math.cos(d * 1.7) * 0.08, 0.26 - (d % 2) * 0.03, Math.sin(d * 1.7) * 0.08));
        m.scale.setScalar(s);
        g.add(at(m, (r(k + 4) - 0.5) * 1.2, 0, (r(k + 8) - 0.5) * 1.2));
      }
      return g;
    }
    case 'R': {
      const big = mesh(new THREE.DodecahedronGeometry(0.62, 0), '#9e9e9e', { flat: true });
      big.scale.set(1, 0.7 + r(1) * 0.3, 0.9);
      big.rotation.set(r(2), r(3) * 3, 0);
      g.add(at(big, 0, 0.35, 0));
      const small = mesh(new THREE.DodecahedronGeometry(0.28, 0), '#8a8a8a', { flat: true });
      g.add(at(small, 0.55, 0.15, 0.4));
      return g;
    }
    case 'M':
    case 'Z': {
      const wall = id === 'M';
      const color = wall ? '#b3a796' : '#a0703c';
      const links = DIRS.filter(([dx, dy]) => CONNECTS[id]!.includes(c.at(c.x + dx, c.y + dy) as ElementId));
      const segs = links.length ? links : ([[1, 0], [-1, 0]] as [number, number][]);
      if (wall) {
        g.add(at(mesh(G.box(0.62, 1.25, 0.62), '#a89b88'), 0, 0.625, 0));
        for (const [dx, dy] of segs) {
          const seg = mesh(G.box(dx ? S / 2 : 0.5, 1.05, dy ? S / 2 : 0.5), color);
          g.add(at(seg, (dx * S) / 4, 0.525, (dy * S) / 4));
          // Steinfugen als dunklere Leisten
          const line = mesh(G.box(dx ? S / 2 : 0.52, 0.04, dy ? S / 2 : 0.52), '#8f8373', { shadow: false });
          g.add(at(line, (dx * S) / 4, 0.55, (dy * S) / 4));
        }
      } else {
        g.add(at(mesh(G.box(0.14, 0.85, 0.14), '#8a5a2c'), 0, 0.425, 0));
        for (const [dx, dy] of segs) {
          for (const h of [0.35, 0.65]) {
            const rail = mesh(G.box(dx ? S / 2 : 0.07, 0.08, dy ? S / 2 : 0.07), color);
            g.add(at(rail, (dx * S) / 4, h, (dy * S) / 4));
          }
          g.add(at(mesh(G.box(0.12, 0.8, 0.12), '#8a5a2c'), (dx * S) / 2.2, 0.4, (dy * S) / 2.2));
        }
      }
      return g;
    }
    case 'H': {
      const wallCol = ['#f3e5c8', '#ffe9d6', '#e8f0e0'][Math.floor(r(1) * 3)];
      const roofCol = ['#b5462e', '#8d5a3b', '#6d4c41'][Math.floor(r(2) * 3)];
      g.add(at(mesh(G.box(1.7, 1.25, 1.5), wallCol), 0, 0.625, 0));
      // Holzbalken an den Ecken (Appenzeller Holzhaus)
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(mesh(G.box(0.1, 1.25, 0.1), '#8b5a2b'), sx * 0.85, 0.625, sz * 0.75));
      const rf = roof(1.95, 1.8, 0.85, roofCol);
      g.add(at(rf, 0, 1.25, 0));
      g.add(at(mesh(G.box(0.2, 0.5, 0.2), '#7a6a5a'), 0.45, 1.75, -0.2));
      g.add(at(mesh(G.box(0.36, 0.62, 0.05), '#7a4a24'), 0, 0.31, 0.76));
      g.add(at(mesh(G.sphere(0.03), '#ffcc33'), 0.12, 0.32, 0.79));
      for (const sx of [-0.55, 0.55]) g.add(at(window_(0.3, 0.3), sx, 0.78, 0.76));
      for (const sx of [-1, 1]) {
        const w = window_(0.3, 0.3);
        w.rotation.y = (sx * Math.PI) / 2;
        g.add(at(w, sx * 0.86, 0.78, 0));
      }
      // Blumenkasten
      g.add(at(mesh(G.box(0.4, 0.1, 0.12), '#8b5a2b'), -0.55, 0.58, 0.82));
      for (let k = 0; k < 3; k++) g.add(at(mesh(G.sphere(0.05), FLOWER_COLORS[k]), -0.68 + k * 0.13, 0.66, 0.82));
      turn();
      return g;
    }
    case 'A': {
      g.add(at(mesh(G.box(1.8, 1.35, 1.6), '#a33a2a'), 0, 0.675, 0));
      g.add(at(roof(2.0, 1.9, 0.9, '#5d4037'), 0, 1.35, 0));
      g.add(at(mesh(G.box(0.8, 0.95, 0.05), '#7b2a1e'), 0, 0.475, 0.81));
      for (const s of [-1, 1]) {
        const bar = mesh(G.box(0.08, 1.15, 0.03), '#ffffff', { shadow: false });
        bar.rotation.z = s * 0.7;
        g.add(at(bar, 0, 0.475, 0.84));
      }
      g.add(at(mesh(G.box(0.84, 0.06, 0.04), '#ffffff', { shadow: false }), 0, 0.95, 0.84));
      g.add(at(window_(0.3, 0.25), 0, 1.6, 0.86));
      turn();
      return g;
    }
    case 'L': {
      g.add(at(mesh(G.cyl(0.05, 0.07, 1.5, 8), '#2f2f35'), 0, 0.75, 0));
      g.add(at(mesh(G.cyl(0.14, 0.16, 0.06, 8), '#2f2f35'), 0, 0.03, 0));
      const lamp = at(mesh(G.box(0.26, 0.32, 0.26), '#ffe27a', { glow: true }), 0, 1.65, 0);
      lamp.userData.lamp = true;
      g.add(lamp);
      g.add(at(mesh(G.cone(0.24, 0.18, 4), '#2f2f35', { flat: true }), 0, 1.9, 0));
      return g;
    }
    case 'N': {
      g.add(at(mesh(G.cyl(0.72, 0.78, 0.5, 16), '#a7a7a7'), 0, 0.25, 0));
      g.add(at(mesh(G.cyl(0.6, 0.6, 0.02, 16), '#4aa3df', { shadow: false }), 0, 0.46, 0));
      g.add(at(mesh(G.cyl(0.09, 0.09, 1.1, 8), '#8b5a2b'), 0, 0.85, 0));
      g.add(at(mesh(G.cyl(0.04, 0.04, 0.35, 6), '#9aa3ad'), 0.16, 1.15, 0).rotateZ(Math.PI / 2));
      const jet = mesh(G.cyl(0.025, 0.03, 0.65, 6), '#9fd3ff', { opacity: 0.7 });
      g.add(at(jet, 0.33, 0.8, 0));
      turn();
      return g;
    }
    case 'K': {
      g.add(at(mesh(G.box(1.2, 0.08, 0.42), '#a0703c'), 0, 0.45, 0));
      g.add(at(mesh(G.box(1.2, 0.32, 0.06), '#a0703c'), 0, 0.72, -0.19));
      for (const sx of [-0.5, 0.5]) for (const sz of [-0.15, 0.15]) g.add(at(mesh(G.box(0.07, 0.45, 0.07), '#5b3b1c'), sx, 0.22, sz));
      turn();
      return g;
    }
    case 'E': {
      const bale = (x: number, z: number, rot: number) => {
        const b = mesh(G.cyl(0.42, 0.42, 0.85, 14), '#e8c15a');
        b.rotation.set(0, rot, Math.PI / 2);
        g.add(at(b, x, 0.42, z));
        const ring = mesh(G.cyl(0.43, 0.43, 0.05, 14), '#c9a040');
        ring.rotation.set(0, rot, Math.PI / 2);
        g.add(at(ring, x, 0.42, z));
      };
      bale(-0.15, -0.3, 0);
      if (r(1) < 0.6) bale(0.3, 0.45, 0.4);
      turn();
      return g;
    }
    case 'Y': {
      // Offenes Holztor zwischen zwei Pfosten; liegt quer zum Zaun
      const leaf = new THREE.Group();
      for (const h of [0.3, 0.62]) leaf.add(at(mesh(G.box(0.9, 0.09, 0.07), '#b98348'), 0.45, h, 0));
      for (const x of [0.06, 0.45, 0.84]) leaf.add(at(mesh(G.box(0.08, 0.5, 0.07), '#b98348'), x, 0.46, 0));
      const diag = mesh(G.box(0.95, 0.07, 0.06), '#a0703c');
      diag.rotation.z = 0.36;
      leaf.add(at(diag, 0.45, 0.46, 0));
      leaf.position.x = -S / 2 + 0.12;
      leaf.rotation.y = 1.15; // aufgeschwungen
      g.add(leaf);
      for (const s of [-1, 1]) g.add(at(mesh(G.box(0.16, 1.0, 0.16), '#7a4a24'), (s * S) / 2.1, 0.5, 0));
      if (!gateAcross(c.at, c.x, c.y)) g.rotation.y = Math.PI / 2;
      return g;
    }
    case 'Q': {
      // Kirche mit Turm, Zwiebelhaube wie im Appenzellerland, Glocke
      g.add(at(mesh(G.box(1.25, 1.2, 1.5), '#f4f1ea'), 0, 0.6, -0.2));
      g.add(at(roof(1.6, 1.4, 0.75, '#8d3b2c'), 0, 1.2, -0.2));
      const tower = new THREE.Group();
      tower.add(at(mesh(G.box(0.62, 2.1, 0.62), '#f4f1ea'), 0, 1.05, 0));
      tower.add(at(mesh(G.box(0.66, 0.1, 0.66), '#8b5a2b'), 0, 2.1, 0));
      const onion = mesh(G.sphere(0.3), '#4a8f7a', { flat: true });
      onion.scale.set(1, 1.15, 1);
      tower.add(at(onion, 0, 2.38, 0));
      tower.add(at(mesh(G.cone(0.1, 0.42, 8), '#4a8f7a'), 0, 2.8, 0));
      tower.add(at(mesh(G.box(0.03, 0.22, 0.03), '#e0b33a'), 0, 3.1, 0));
      tower.add(at(mesh(G.box(0.14, 0.03, 0.03), '#e0b33a'), 0, 3.12, 0));
      // Uhr und Schallfenster mit Glocke
      tower.add(at(mesh(G.cyl(0.17, 0.17, 0.03, 16), '#ffffff'), 0, 1.45, 0.32).rotateX(Math.PI / 2));
      tower.add(at(mesh(G.box(0.02, 0.12, 0.02), '#222222', { shadow: false }), 0, 1.49, 0.34));
      tower.add(at(mesh(G.box(0.24, 0.32, 0.05), '#3a2e2a'), 0, 1.85, 0.3));
      tower.add(at(mesh(G.cone(0.08, 0.14, 10), '#e0b33a'), 0, 1.84, 0.27));
      g.add(at(tower, 0, 0, 0.62));
      g.add(at(mesh(G.box(0.3, 0.5, 0.05), '#7a4a24'), 0, 0.25, 0.94));
      for (const sx of [-1, 1]) {
        const w = window_(0.18, 0.4);
        w.rotation.y = (sx * Math.PI) / 2;
        g.add(at(w, sx * 0.63, 0.7, -0.3));
      }
      g.userData.church = true;
      turn();
      return g;
    }
    case 'V': {
      // Gemüsebeete: Salat, Kohl und Rüebli in Reihen
      g.add(at(mesh(G.box(1.75, 0.06, 1.75), '#6b4a2f', { shadow: false }), 0, 0.03, 0));
      for (const [k, z] of [-0.55, 0, 0.55].entries()) {
        g.add(at(mesh(G.box(1.6, 0.1, 0.3), '#7d5636', { shadow: false }), 0, 0.08, z));
        for (let i = 0; i < 5; i++) {
          const x = -0.64 + i * 0.32;
          if (k === 1) {
            g.add(at(mesh(G.cone(0.035, 0.12, 6), '#ff8c1a'), x, 0.14, z).rotateX(Math.PI));
            g.add(at(mesh(G.cone(0.05, 0.14, 5), '#4caf50', { flat: true }), x, 0.24, z));
          } else {
            g.add(at(mesh(G.ball(0.11), k ? '#7cc35a' : '#a7d36f', { flat: true }), x, 0.2, z));
          }
        }
      }
      turn();
      return g;
    }
    case 'I': {
      // Berg mit Schneekappe, ragt etwas über sein Feld hinaus
      const rock = mesh(new THREE.ConeGeometry(1.25, 2.6, 7, 3), '#8a8f86', { flat: true });
      rock.rotation.y = r(1) * Math.PI;
      g.add(at(rock, 0, 1.3, 0));
      const snow = mesh(new THREE.ConeGeometry(0.52, 1.08, 7, 1), '#f7fbff', { flat: true });
      snow.rotation.y = rock.rotation.y;
      g.add(at(snow, 0, 2.08, 0));
      for (let k = 0; k < 3; k++) {
        const a = r(k + 2) * Math.PI * 2;
        g.add(at(mesh(G.ball(0.28 + r(k + 6) * 0.15), '#7c8178', { flat: true }), Math.cos(a) * 0.95, 0.15, Math.sin(a) * 0.95));
      }
      g.add(at(mesh(G.ball(0.3), '#6aa84f', { flat: true }), -0.8, 0.1, 0.6));
      return g;
    }
    case 'S': {
      g.add(farmer());
      g.userData.npc = 'S';
      turn();
      return g;
    }
    case 'f':
      return null; // Funki fliegt herum (scene.ts)
    case 'C':
    case 'O':
    case 'J':
      return null; // Tiere baut animals.ts, sie laufen herum
  }
  return null;
}
