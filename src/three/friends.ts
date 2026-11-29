import * as THREE from 'three';
import { at, mesh } from './materials';

/** Funki aus „Funki und die Welt der Lichter“: ein leuchtendes Lichtwesen mit Flügeln und Fühlern */
export function createFunki(): { root: THREE.Group; update(dt: number, happy: number): void } {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), new THREE.MeshLambertMaterial({ color: '#ffd23f', emissive: '#ffb627', emissiveIntensity: 0.65 }));
  body.add(ball);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.205, 20, 10, 0, Math.PI * 2, Math.PI * 0.58, Math.PI * 0.42), new THREE.MeshLambertMaterial({ color: '#ffb627', emissive: '#ff9a1a', emissiveIntensity: 0.5 }));
  body.add(at(belly, 0, 0, 0.012));
  for (const s of [-1, 1]) {
    body.add(at(mesh(new THREE.SphereGeometry(0.045, 10, 8), '#1d2350', { shadow: false }), s * 0.08, 0.04, 0.18));
    body.add(at(mesh(new THREE.SphereGeometry(0.016, 8, 6), '#ffffff', { glow: true }), s * 0.08 + 0.015, 0.06, 0.22));
    body.add(at(mesh(new THREE.SphereGeometry(0.03, 8, 6), '#ff8fb1', { shadow: false }), s * 0.15, -0.02, 0.15));
    const ant = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 5), '#1d2350', { shadow: false });
    ant.rotation.z = -s * 0.45;
    body.add(at(ant, s * 0.07, 0.27, 0));
    body.add(at(mesh(new THREE.SphereGeometry(0.035, 8, 6), '#ff8fb1', { glow: true }), s * 0.12, 0.36, 0));
  }
  const mouth = mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 12, Math.PI), '#1d2350', { shadow: false });
  mouth.rotation.z = Math.PI;
  body.add(at(mouth, 0, -0.04, 0.2));
  const wings = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    const wing = mesh(new THREE.SphereGeometry(0.15, 12, 8), '#ffffff', { opacity: 0.8 });
    wing.scale.set(1, 0.6, 0.15);
    pivot.add(at(wing, s * 0.14, 0, 0));
    pivot.rotation.z = s * 0.5;
    body.add(at(pivot, s * 0.12, 0.12, -0.1));
    return { pivot, s };
  });
  const light = new THREE.PointLight('#ffd36b', 1.2, 3.5, 1.5);
  root.add(light);
  let t = Math.random() * 5;
  return {
    root,
    update(dt, happy) {
      t += dt;
      body.position.y = Math.sin(t * 2.2) * 0.08 + happy * Math.abs(Math.sin(t * 9)) * 0.25;
      body.rotation.y = happy * t * 8;
      for (const { pivot, s } of wings) pivot.rotation.z = s * (0.5 + Math.sin(t * 18) * 0.45);
    },
  };
}

/** Ein verlorenes Licht von Funki: kleiner leuchtender Funke zum Einsammeln */
export function createSpark(): THREE.Group {
  const g = new THREE.Group();
  const core = mesh(new THREE.OctahedronGeometry(0.16), '#fff3a0', { glow: true });
  core.position.y = 0.9;
  g.add(core);
  const ring = mesh(new THREE.RingGeometry(0.3, 0.4, 20), '#ffd23f', { glow: true });
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  g.add(ring);
  return g;
}
