import { describe, expect, it } from 'vitest';
import { cameraOffset, pinchZoom, ZOOM_MAX, ZOOM_MIN } from './zoom';

describe('Zwei-Finger-Zoom', () => {
  it('Finger auseinander = näher heran, zusammen = weiter weg', () => {
    expect(pinchZoom(1, 100, 200)).toBeCloseTo(0.55);
    expect(pinchZoom(1, 200, 100)).toBeCloseTo(2);
  });
  it('bleibt in sinnvollen Grenzen', () => {
    expect(pinchZoom(1, 10, 1000)).toBe(ZOOM_MIN);
    expect(pinchZoom(1, 1000, 10)).toBe(ZOOM_MAX);
  });
  it('herausgezoomt ist die Kamera höher und steiler über Findus', () => {
    const near = cameraOffset(1);
    const far = cameraOffset(3);
    expect(far.height).toBeGreaterThan(near.height * 3);
    expect(far.height / far.back).toBeGreaterThan(near.height / near.back);
  });
});
