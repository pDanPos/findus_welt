import * as THREE from 'three';
import type { AnimalKind } from '../world/elements';
import { at, mesh } from './materials';

/** 3D-Modell eines Tiers, schaut entlang +Z. Beine und Kopf sind beweglich. */
export interface AnimalModel {
  root: THREE.Group;
  update(dt: number, moving: boolean, asleep?: boolean): void;
}

const G = {
  box: (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d),
  sphere: (r: number) => new THREE.SphereGeometry(r, 12, 8),
  ball: (r: number) => new THREE.IcosahedronGeometry(r, 1),
  cyl: (rt: number, rb: number, h: number, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg),
  cone: (r: number, h: number, seg = 6) => new THREE.ConeGeometry(r, h, seg),
};

function leg(parent: THREE.Object3D, x: number, y: number, z: number, len: number, thick: number, color: string, foot?: string) {
  const g = new THREE.Group();
  parent.add(at(g, x, y, z));
  g.add(at(mesh(G.box(thick, len, thick), color), 0, -len / 2, 0));
  if (foot) g.add(at(mesh(G.box(thick * 1.1, len * 0.18, thick * 1.1), foot), 0, -len + len * 0.09, 0));
  return g;
}

function cow() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(at(mesh(G.box(0.55, 0.5, 1.05), '#8d5a3b'), 0, 0.78, 0));
  body.add(at(mesh(G.box(0.57, 0.3, 0.35), '#f4efe6'), 0, 0.8, 0.12));
  const head = new THREE.Group();
  body.add(at(head, 0, 0.98, 0.6));
  head.add(mesh(G.box(0.32, 0.32, 0.34), '#8d5a3b'));
  head.add(at(mesh(G.box(0.26, 0.18, 0.12), '#f1c7b4'), 0, -0.08, 0.2));
  head.add(at(mesh(G.box(0.1, 0.18, 0.02), '#f4efe6', { shadow: false }), 0, 0.05, 0.175));
  for (const s of [-1, 1]) {
    const horn = mesh(G.cone(0.035, 0.16), '#f4efe6');
    horn.rotation.z = -s * 0.8;
    head.add(at(horn, s * 0.2, 0.19, 0));
    head.add(at(mesh(G.box(0.14, 0.06, 0.08), '#6d4630'), s * 0.21, 0.08, -0.04));
    head.add(at(mesh(G.sphere(0.025), '#1a1a1a', { shadow: false }), s * 0.1, 0.06, 0.17));
  }
  // Glocke
  body.add(at(mesh(G.cyl(0.07, 0.09, 0.12, 10), '#e0b33a'), 0, 0.6, 0.55));
  const legs = [
    [-0.18, 0.38],
    [0.18, -0.38],
    [0.18, 0.38],
    [-0.18, -0.38],
  ].map(([x, z]) => leg(body, x, 0.55, z, 0.55, 0.11, '#8d5a3b', '#3a2a1a'));
  body.add(at(mesh(G.sphere(0.09), '#f1c7b4'), 0, 0.5, -0.2));
  const tail = mesh(G.cyl(0.02, 0.02, 0.5, 4), '#8d5a3b');
  tail.rotation.x = 0.3;
  body.add(at(tail, 0, 0.75, -0.55));
  return { root, body, head, legs, swing: 0.45, rate: 7, graze: 0.35 };
}

function sheep() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  // Wolle aus vielen Kugeln
  for (const [x, y, z, r] of [
    [0, 0.62, 0, 0.32],
    [0.14, 0.66, 0.2, 0.22],
    [-0.14, 0.66, 0.2, 0.22],
    [0.14, 0.66, -0.2, 0.22],
    [-0.14, 0.66, -0.2, 0.22],
    [0, 0.8, 0.05, 0.22],
    [0, 0.58, -0.32, 0.18],
  ])
    body.add(at(mesh(G.ball(r), '#f4f1ea', { flat: true }), x, y, z));
  const head = new THREE.Group();
  body.add(at(head, 0, 0.74, 0.4));
  head.add(mesh(G.box(0.2, 0.24, 0.26), '#2b2522'));
  head.add(at(mesh(G.ball(0.12), '#f4f1ea', { flat: true }), 0, 0.13, -0.04));
  for (const s of [-1, 1]) {
    const ear = mesh(G.box(0.14, 0.05, 0.08), '#2b2522');
    ear.rotation.z = s * 0.3;
    head.add(at(ear, s * 0.15, 0.04, -0.02));
    head.add(at(mesh(G.sphere(0.022), '#ffffff', { shadow: false }), s * 0.06, 0.04, 0.13));
  }
  const legs = [
    [-0.12, 0.2],
    [0.12, -0.2],
    [0.12, 0.2],
    [-0.12, -0.2],
  ].map(([x, z]) => leg(body, x, 0.42, z, 0.42, 0.08, '#2b2522'));
  return { root, body, head, legs, swing: 0.5, rate: 8, graze: 0.4 };
}

function chicken() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const color = Math.random() < 0.5 ? '#ffffff' : '#b5652b';
  const torso = mesh(G.sphere(0.13), color);
  torso.scale.set(0.9, 0.9, 1.2);
  body.add(at(torso, 0, 0.24, 0));
  const tail = mesh(G.cone(0.08, 0.16, 5), color, { flat: true });
  tail.rotation.x = -0.9;
  body.add(at(tail, 0, 0.32, -0.13));
  const head = new THREE.Group();
  body.add(at(head, 0, 0.36, 0.11));
  head.add(mesh(G.sphere(0.075), color));
  head.add(at(mesh(G.box(0.025, 0.06, 0.08), '#e53935'), 0, 0.07, 0));
  head.add(at(mesh(G.box(0.025, 0.05, 0.03), '#e53935'), 0, -0.06, 0.05));
  const beak = mesh(G.cone(0.025, 0.06, 4), '#ffb300');
  beak.rotation.x = Math.PI / 2;
  head.add(at(beak, 0, -0.005, 0.09));
  for (const s of [-1, 1]) head.add(at(mesh(G.sphere(0.014), '#111111', { shadow: false }), s * 0.045, 0.02, 0.05));
  const legs = [
    [-0.05, 0],
    [0.05, 0],
  ].map(([x, z]) => leg(body, x, 0.14, z, 0.14, 0.02, '#ffb300'));
  return { root, body, head, legs, swing: 0.7, rate: 16, graze: 0.8 };
}

function duck() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const torso = mesh(G.sphere(0.15), '#f5f2e8');
  torso.scale.set(0.85, 0.7, 1.25);
  body.add(at(torso, 0, 0.1, 0));
  const tail = mesh(G.cone(0.07, 0.14, 5), '#f5f2e8', { flat: true });
  tail.rotation.x = -1.1;
  body.add(at(tail, 0, 0.16, -0.18));
  for (const s of [-1, 1]) {
    const wing = mesh(G.sphere(0.09), '#e6e0d2');
    wing.scale.set(0.35, 0.6, 1.2);
    body.add(at(wing, s * 0.12, 0.14, -0.02));
  }
  const head = new THREE.Group();
  body.add(at(head, 0, 0.27, 0.13));
  head.add(mesh(G.sphere(0.08), '#2f7d4a'));
  const beak = mesh(G.box(0.07, 0.03, 0.1), '#ffb300');
  head.add(at(beak, 0, -0.02, 0.1));
  for (const s of [-1, 1]) head.add(at(mesh(G.sphere(0.014), '#111111', { shadow: false }), s * 0.05, 0.02, 0.05));
  head.add(at(mesh(G.box(0.17, 0.025, 0.06), '#ffffff', { shadow: false }), 0, -0.06, -0.01));
  // Enten paddeln unter Wasser: keine sichtbaren Beine, dafür kleine Wellen
  const ripple = mesh(new THREE.RingGeometry(0.2, 0.26, 20), '#d7ecfb', { opacity: 0.6 });
  ripple.rotation.x = -Math.PI / 2;
  root.add(at(ripple, 0, 0.045, 0));
  return { root, body, head, legs: [] as THREE.Group[], swing: 0, rate: 0, graze: 0.9 };
}

export function createAnimal(kind: AnimalKind): AnimalModel {
  const parts = kind === 'C' ? cow() : kind === 'O' ? sheep() : kind === 'X' ? duck() : chicken();
  const { root, body, head, legs, swing, rate, graze } = parts;
  let sleep = 0;
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  let phase = 0;
  let t = Math.random() * 10;
  let eat = 0;
  const headRest = head.rotation.x;
  return {
    root,
    update(dt, moving, asleep = false) {
      t += dt;
      // Schlafen: hinsetzen, Kopf einziehen
      sleep = asleep ? Math.min(1, sleep + dt) : Math.max(0, sleep - dt * 2);
      body.position.y = -sleep * 0.1;
      if (sleep > 0) {
        head.rotation.x = headRest + sleep * 0.5;
        legs.forEach((l) => (l.rotation.x = 0));
        return;
      }
      if (moving) phase += dt * rate;
      const s = moving ? Math.sin(phase) * swing : 0;
      legs.forEach((l, k) => (l.rotation.x = k % 2 ? -s : s));
      // Im Stehen ab und zu grasen bzw. picken
      eat = moving ? Math.max(0, eat - dt * 3) : Math.min(1, eat + dt * 1.5);
      if (kind === 'X') body.position.y = Math.sin(t * 2) * 0.012;
      const peck = kind === 'J' ? Math.max(0, Math.sin(t * 6)) : 0.5 + 0.5 * Math.sin(t * 1.3);
      head.rotation.x = headRest + eat * graze * peck;
    },
  };
}
