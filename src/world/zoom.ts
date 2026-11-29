/**
 * Zoom der 3D-Kamera mit zwei Fingern (oder Mausrad).
 * 1 = normale Ansicht hinter Findus. Kleiner = näher dran, größer = höher und weiter weg für den Überblick.
 */
export const ZOOM_MIN = 0.55;
export const ZOOM_MAX = 4;

export const clampZoom = (z: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));

/**
 * Neuer Zoom beim Auseinander-/Zusammenziehen: Finger auseinander (größerer Abstand) = hineinzoomen.
 * `start` ist der Zoom beim Aufsetzen der Finger, `d0`/`d` der Fingerabstand am Anfang und jetzt.
 */
export function pinchZoom(start: number, d0: number, d: number): number {
  if (d0 <= 0 || d <= 0) return clampZoom(start);
  return clampZoom((start * d0) / d);
}

/** Kamera relativ zu Findus: Abstand nach hinten, Höhe, und wie weit vor Findus sie hinschaut */
export function cameraOffset(zoom: number): { back: number; height: number; ahead: number } {
  const z = clampZoom(zoom);
  // Beim Herauszoomen steigt die Kamera stärker, als sie zurückweicht: mehr Draufsicht, besserer Überblick
  return { back: 5.6 * Math.pow(z, 0.85), height: 3.9 * Math.pow(z, 1.25), ahead: 1.5 / Math.max(1, z) };
}
