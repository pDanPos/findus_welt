import * as THREE from 'three';
import { mat } from './materials';
import { S } from './models';
import { seeded } from '../world/random';

const shaft = new THREE.CylinderGeometry(0.035, 0.035, 0.3, 8);
const knob = new THREE.SphereGeometry(0.05, 10, 8);
const mound = new THREE.SphereGeometry(0.22, 12, 8);

/** Ein Knochen, halb in einem kleinen Erdhügel. (x, y) in Feld-Koordinaten. */
export function createBone(x: number, y: number, k = 0): THREE.Group {
  const g = new THREE.Group();
  const dirt = new THREE.Mesh(mound, mat('#8a5f3a'));
  dirt.scale.set(1, 0.28, 0.8);
  dirt.receiveShadow = true;
  g.add(dirt);
  const bone = new THREE.Group();
  const white = mat('#f6efdd');
  const s = new THREE.Mesh(shaft, white);
  s.rotation.z = Math.PI / 2;
  bone.add(s);
  for (const sx of [-0.16, 0.16]) for (const sz of [-0.035, 0.035]) bone.add(new THREE.Mesh(knob, white).translateX(sx).translateZ(sz));
  bone.traverse((o) => (o.castShadow = true));
  bone.position.y = 0.07;
  bone.rotation.y = seeded(Math.round(x * 10), Math.round(y * 10), k) * Math.PI * 2;
  bone.rotation.z = 0.15;
  g.add(bone);
  g.position.set(x * S, 0, y * S);
  return g;
}
