import { FIELD_H, FIELD_W } from "./constants";

export interface Vec {
  x: number;
  y: number;
}

export function wrapCoord(v: number, max: number): number {
  let r = v % max;
  if (r < 0) r += max;
  return r;
}

export function wrapPosition(p: Vec): void {
  p.x = wrapCoord(p.x, FIELD_W);
  p.y = wrapCoord(p.y, FIELD_H);
}

/** Shortest signed delta from a to b on a wrapping axis of the given length. */
function wrappedAxisDelta(a: number, b: number, length: number): number {
  let d = b - a;
  d = ((d + length / 2) % length + length) % length - length / 2;
  return d;
}

/** Shortest wrapped vector from a to b (b - a), accounting for the torus wrap. */
export function wrappedDelta(a: Vec, b: Vec): Vec {
  return {
    x: wrappedAxisDelta(a.x, b.x, FIELD_W),
    y: wrappedAxisDelta(a.y, b.y, FIELD_H),
  };
}

export function wrappedDistance(a: Vec, b: Vec): number {
  const d = wrappedDelta(a, b);
  return Math.hypot(d.x, d.y);
}

export function length(v: Vec): number {
  return Math.hypot(v.x, v.y);
}

export function normalize(v: Vec): Vec {
  const l = length(v);
  if (l < 1e-9) return { x: 0, y: 0 };
  return { x: v.x / l, y: v.y / l };
}

export function scale(v: Vec, s: number): Vec {
  return { x: v.x * s, y: v.y * s };
}

export function add(a: Vec, b: Vec): Vec {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Vec, b: Vec): Vec {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function degToRad(d: number): number {
  return (d * Math.PI) / 180;
}

export function radToDeg(r: number): number {
  return (r * 180) / Math.PI;
}

/** Angle (deg, clockwise from +x, y-down) from unit/any vector. */
export function angleOf(v: Vec): number {
  return radToDeg(Math.atan2(v.y, v.x));
}

export function fromAngle(deg: number): Vec {
  const r = degToRad(deg);
  return { x: Math.cos(r), y: Math.sin(r) };
}

/** Smallest signed difference target-from in degrees, in range (-180, 180]. */
export function angleDelta(from: number, to: number): number {
  let d = (to - from) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

export function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}
