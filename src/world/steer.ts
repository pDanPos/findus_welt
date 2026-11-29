/**
 * Joystick-Steuerung: Der Punkt im Kreis zeigt, wohin Findus laufen soll, so wie man es auf dem
 * Bildschirm sieht (oben = vom Betrachter weg, rechts = nach rechts). Findus dreht sich zügig in diese
 * Richtung und läuft los, je weiter der Punkt gezogen ist, desto schneller.
 * Winkel im Bogenmaß, Blickrichtung (sin, cos) in Karten-Koordinaten (x, y).
 */
export interface Stick {
  /** -1 (links) bis 1 (rechts) */
  x: number;
  /** -1 (unten) bis 1 (oben) */
  y: number;
}

export const DEAD_ZONE = 0.15;
const TURN_SPEED = 9; // Bogenmaß pro Sekunde

/** Kleinster Winkelunterschied von a nach b (-π bis π) */
export const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** Richtung auf der Karte, in die der Joystick zeigt, oder null in der Ruhezone */
export function stickDirection(stick: Stick, cameraYaw: number): number | null {
  if (Math.hypot(stick.x, stick.y) < DEAD_ZONE) return null;
  // Rechts auf dem Bildschirm ist eine Vierteldrehung gegen die Blickrichtung (siehe Kamera hinter Findus)
  return cameraYaw + Math.atan2(-stick.x, stick.y);
}

/** Neue Blickrichtung von Findus und Tempo (0 bis 1) für diesen Moment */
export function steer(heading: number, cameraYaw: number, stick: Stick, dt: number): { heading: number; speed: number } {
  const target = stickDirection(stick, cameraYaw);
  if (target === null) return { heading, speed: 0 };
  const diff = angleDiff(heading, target);
  const step = Math.sign(diff) * Math.min(Math.abs(diff), TURN_SPEED * dt);
  const next = heading + step;
  const strength = Math.min(1, (Math.hypot(stick.x, stick.y) - DEAD_ZONE) / (1 - DEAD_ZONE) + 0.25);
  // Erst drehen, dann laufen: zeigt Findus noch woandershin, läuft er langsamer
  const align = Math.max(0, Math.cos(angleDiff(next, target)));
  return { heading: next, speed: strength * align };
}

/** Joystick-Punkt aus einer Fingerposition relativ zur Kreismitte (in Pixeln), auf den Kreis begrenzt */
export function stickFromDrag(dx: number, dy: number, radius: number): Stick {
  const len = Math.hypot(dx, dy);
  const k = len > radius ? radius / len : 1;
  return { x: (dx * k) / radius, y: (-dy * k) / radius };
}
