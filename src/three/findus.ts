import * as THREE from 'three';
import { at, mesh } from './materials';

/**
 * Findus, ein Appenzeller Sennenhund: schwarzes Fell, weiße Blesse auf der Stirn,
 * weiße Schnauze, Brust und Pfoten, rotbraune Abzeichen an Backen, über den Augen und an den Beinen,
 * und die typische geringelte Rute über dem Rücken.
 * Schaut entlang +Z. Höhe etwa 0,9 Einheiten.
 */
export interface Findus {
  root: THREE.Group;
  /** Lauf-Animation: speed 0 = steht, 1 = läuft */
  update(dt: number, speed: number): void;
  jump(): void;
  /** Buddeln: Kopf runter, Vorderpfoten scharren */
  dig(): void;
  /** Halsband (Farbe, mit Glocke?) und Hut anziehen */
  dress(collar: string, bell: boolean, hat: string): void;
}

const BLACK = '#1d1b1c';
const WHITE = '#f6f3ee';
const TAN = '#b8602a';

export function createFindus(): Findus {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Rumpf
  const torso = mesh(new THREE.CapsuleGeometry(0.2, 0.5, 6, 12), BLACK);
  torso.rotation.x = Math.PI / 2;
  body.add(at(torso, 0, 0.52, -0.02));
  // weiße Brust und Bauch
  const chest = mesh(new THREE.SphereGeometry(0.17, 14, 10), WHITE);
  chest.scale.set(1, 1.15, 0.9);
  body.add(at(chest, 0, 0.5, 0.24));
  const belly = mesh(new THREE.SphereGeometry(0.15, 12, 8), WHITE);
  belly.scale.set(0.9, 0.6, 1.8);
  body.add(at(belly, 0, 0.4, 0.02));

  // Kopf
  const head = new THREE.Group();
  body.add(at(head, 0, 0.78, 0.36));
  const skull = mesh(new THREE.SphereGeometry(0.16, 16, 12), BLACK);
  skull.scale.set(1, 0.95, 1.05);
  head.add(skull);
  const blaze = mesh(new THREE.BoxGeometry(0.05, 0.13, 0.04), WHITE);
  blaze.rotation.x = -0.5;
  head.add(at(blaze, 0, 0.07, 0.13));
  const muzzle = mesh(new THREE.BoxGeometry(0.15, 0.11, 0.17), WHITE);
  head.add(at(muzzle, 0, -0.04, 0.17));
  const nose = mesh(new THREE.SphereGeometry(0.035, 10, 8), BLACK);
  head.add(at(nose, 0, -0.005, 0.26));
  const mouth = mesh(new THREE.BoxGeometry(0.08, 0.012, 0.03), '#3a2a2a');
  head.add(at(mouth, 0, -0.085, 0.24));
  for (const s of [-1, 1]) {
    const cheek = mesh(new THREE.SphereGeometry(0.055, 10, 8), TAN);
    head.add(at(cheek, s * 0.09, -0.06, 0.1));
    const brow = mesh(new THREE.SphereGeometry(0.026, 8, 6), TAN);
    head.add(at(brow, s * 0.065, 0.075, 0.135));
    const eye = mesh(new THREE.SphereGeometry(0.028, 10, 8), '#3b2412', { shadow: false });
    head.add(at(eye, s * 0.065, 0.035, 0.14));
    const shine = mesh(new THREE.SphereGeometry(0.009, 6, 4), '#ffffff', { glow: true });
    head.add(at(shine, s * 0.065 + 0.008, 0.045, 0.165));
    // Schlappohren: Dreiecke, die seitlich herunterhängen
    const ear = mesh(new THREE.ConeGeometry(0.075, 0.14, 3), BLACK, { flat: true });
    ear.rotation.set(0, 0, s * (Math.PI - 0.45));
    head.add(at(ear, s * 0.15, 0.03, -0.01));
  }
  // rotes Halsband mit goldener Marke
  const collarMat = new THREE.MeshLambertMaterial({ color: '#d83a3a' });
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 18), collarMat);
  collar.castShadow = true;
  collar.rotation.x = Math.PI / 2 - 0.5;
  body.add(at(collar, 0, 0.66, 0.27));
  const tag = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 10), '#ffcc33');
  tag.rotation.x = Math.PI / 2 - 0.3;
  body.add(at(tag, 0, 0.56, 0.38));

  // Beine: rotbraun mit weißen Pfoten, Drehpunkt an der Hüfte
  const legs: THREE.Group[] = [];
  for (const [x, z] of [
    [-0.11, 0.22],
    [0.11, 0.22],
    [-0.11, -0.24],
    [0.11, -0.24],
  ]) {
    const leg = new THREE.Group();
    body.add(at(leg, x, 0.42, z));
    const upper = mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.18, 8), BLACK);
    leg.add(at(upper, 0, -0.06, 0));
    const lower = mesh(new THREE.CylinderGeometry(0.048, 0.045, 0.2, 8), TAN);
    leg.add(at(lower, 0, -0.22, 0));
    const paw = mesh(new THREE.SphereGeometry(0.058, 10, 8), WHITE);
    paw.scale.set(1, 0.65, 1.3);
    leg.add(at(paw, 0, -0.34, 0.02));
    legs.push(leg);
  }

  // Geringelte Rute (Posthorn) mit weißer Spitze, liegt über dem Rücken
  const tail = new THREE.Group();
  body.add(at(tail, 0, 0.68, -0.36));
  const curl = mesh(new THREE.TorusGeometry(0.12, 0.05, 8, 18, Math.PI * 1.6), BLACK);
  curl.rotation.set(0, Math.PI / 2, -0.3);
  tail.add(at(curl, 0, 0.13, 0.02));
  const tip = mesh(new THREE.SphereGeometry(0.065, 10, 8), WHITE);
  tail.add(at(tip, 0, 0.2, 0.12));
  // braune Abzeichen am Po und weißer Rand unter der Rute
  const seat = mesh(new THREE.SphereGeometry(0.1, 10, 8), TAN);
  seat.scale.set(1.3, 0.8, 0.5);
  body.add(at(seat, 0, 0.46, -0.44));

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });

  let phase = 0;
  let t = 0;
  let jumpT = -1;
  let digT = -1;
  // Glocke am Halsband und Hut auf dem Kopf, je nach Album
  const bell = mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.07, 10), '#e0b33a');
  body.add(at(bell, 0, 0.53, 0.38));
  bell.visible = false;
  let hatGroup: THREE.Group | null = null;
  return {
    root,
    jump() {
      if (jumpT < 0) jumpT = 0;
    },
    dig() {
      digT = 0;
    },
    dress(color, withBell, hat) {
      collarMat.color.set(color);
      bell.visible = withBell;
      tag.visible = !withBell;
      if (hatGroup) head.remove(hatGroup);
      hatGroup = makeHat(hat);
      if (hatGroup) head.add(hatGroup);
    },
    update(dt, speed) {
      t += dt;
      phase += dt * 11 * Math.abs(speed);
      const swing = Math.sin(phase) * 0.7 * Math.min(1, Math.abs(speed));
      legs[0].rotation.x = swing;
      legs[3].rotation.x = swing;
      legs[1].rotation.x = -swing;
      legs[2].rotation.x = -swing;
      body.position.y = Math.abs(Math.sin(phase)) * 0.03 * Math.min(1, Math.abs(speed));
      // Schwanzwedeln: immer ein bisschen, beim Laufen mehr
      tail.rotation.z = Math.sin(t * (speed ? 14 : 7)) * (speed ? 0.35 : 0.2);
      head.rotation.x = Math.sin(t * 1.7) * 0.05;
      if (digT >= 0) {
        digT += dt;
        const k = Math.min(1, digT / 1.4);
        const down = Math.sin(k * Math.PI);
        body.rotation.x = down * 0.28;
        head.rotation.x = down * 0.5;
        legs[0].rotation.x = -0.6 * down + Math.sin(digT * 26) * 0.6 * down;
        legs[2].rotation.x = -0.6 * down - Math.sin(digT * 26) * 0.6 * down;
        tail.rotation.z = Math.sin(t * 18) * 0.45;
        if (k >= 1) {
          digT = -1;
          body.rotation.x = 0;
        }
      }
      if (jumpT >= 0) {
        jumpT += dt;
        const k = jumpT / 0.5;
        root.position.y = k < 1 ? Math.sin(k * Math.PI) * 0.45 : 0;
        if (k >= 1) jumpT = -1;
      }
    },
  };
}

/** Hüte für Findus' Kopf (Kopfmitte bei 0,0,0, Radius etwa 0.16) */
function makeHat(id: string): THREE.Group | null {
  const g = new THREE.Group();
  switch (id) {
    case 'hat-senn': {
      // Schwarzer Sennenhut mit gelbem Band und Blume
      g.add(at(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.015, 20), '#1d1b1c'), 0, 0.14, 0));
      g.add(at(mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.1, 16), '#1d1b1c'), 0, 0.2, 0));
      g.add(at(mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.025, 16), '#ffd23f'), 0, 0.165, 0));
      g.add(at(mesh(new THREE.SphereGeometry(0.03, 8, 6), '#ff6b9a'), 0.1, 0.18, 0.04));
      break;
    }
    case 'hat-blumen': {
      const colors = ['#ff6b9a', '#ffd23f', '#ffffff', '#b07cff', '#ff8c42'];
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        g.add(at(mesh(new THREE.SphereGeometry(0.035, 8, 6), colors[k % colors.length]), Math.cos(a) * 0.13, 0.12, Math.sin(a) * 0.13));
      }
      break;
    }
    case 'hat-fuehler': {
      for (const s of [-1, 1]) {
        const stick = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 5), '#1d2350');
        stick.rotation.z = -s * 0.4;
        g.add(at(stick, s * 0.07, 0.22, 0));
        g.add(at(mesh(new THREE.SphereGeometry(0.035, 8, 6), '#ff8fb1', { glow: true }), s * 0.11, 0.31, 0));
      }
      break;
    }
    case 'hat-muetze': {
      const cap = mesh(new THREE.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#d32f2f');
      g.add(at(cap, 0, 0.07, -0.01));
      g.add(at(mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 20), '#ffffff'), 0, 0.08, -0.01).rotateX(Math.PI / 2));
      g.add(at(mesh(new THREE.SphereGeometry(0.045, 10, 8), '#ffffff'), 0, 0.23, -0.01));
      break;
    }
    case 'hat-krone': {
      g.add(at(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 10, 1, true), '#ffd23f'), 0, 0.17, 0));
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        g.add(at(mesh(new THREE.ConeGeometry(0.025, 0.07, 4), '#ffd23f'), Math.cos(a) * 0.1, 0.24, Math.sin(a) * 0.1));
      }
      g.add(at(mesh(new THREE.SphereGeometry(0.025, 8, 6), '#e53935'), 0, 0.17, 0.1));
      break;
    }
    default:
      return null;
  }
  return g;
}
