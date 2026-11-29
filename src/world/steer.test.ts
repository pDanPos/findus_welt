import { describe, expect, it } from 'vitest';
import { angleDiff, steer, stickDirection, stickFromDrag } from './steer';

const run = (stick: { x: number; y: number }, camYaw = 0, heading = 0) => {
  let h = heading;
  let speed = 0;
  for (let k = 0; k < 60; k++) ({ heading: h, speed } = steer(h, camYaw, stick, 1 / 60));
  return { h, speed };
};

describe('Joystick', () => {
  it('Punkt in der Mitte: Findus bleibt stehen', () => {
    expect(steer(1, 0, { x: 0.05, y: 0.05 }, 0.1)).toEqual({ heading: 1, speed: 0 });
  });
  it('nach oben ziehen: geradeaus, volle Geschwindigkeit', () => {
    const r = run({ x: 0, y: 1 });
    expect(r.h).toBeCloseTo(0);
    expect(r.speed).toBeCloseTo(1);
  });
  it('nach rechts ziehen: Findus dreht sich nach rechts (wie die rechte Taste vorher)', () => {
    // Vorher drehte „rechts“ die Blickrichtung ins Negative
    expect(angleDiff(0, run({ x: 1, y: 0 }).h)).toBeCloseTo(-Math.PI / 2);
    expect(angleDiff(0, run({ x: -1, y: 0 }).h)).toBeCloseTo(Math.PI / 2);
  });
  it('nach unten ziehen: Findus dreht um und läuft auf die Kamera zu', () => {
    expect(Math.abs(angleDiff(0, run({ x: 0, y: -1 }).h))).toBeCloseTo(Math.PI);
  });
  it('Richtung hängt von der Kamera ab, nicht von Findus', () => {
    expect(stickDirection({ x: 0, y: 1 }, 2)).toBeCloseTo(2);
  });
  it('erst drehen, dann laufen', () => {
    const first = steer(0, 0, { x: 0, y: -1 }, 1 / 60);
    expect(first.speed).toBe(0);
  });
  it('wenig ziehen = langsam', () => {
    expect(run({ x: 0, y: 0.3 }).speed).toBeLessThan(0.6);
  });
  it('Finger außerhalb des Kreises wird auf den Rand begrenzt, oben ist positiv', () => {
    const s = stickFromDrag(0, -200, 50);
    expect(s.x).toBeCloseTo(0);
    expect(s.y).toBeCloseTo(1);
  });
});
