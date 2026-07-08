import { RockSize } from "./constants";
import { Vec } from "./vec";

export interface Ship {
  pos: Vec;
  vel: Vec;
  facing: number; // degrees
  thrusting: boolean;
  alive: boolean;
  invulnerableUntil: number; // sim time; ship ignores collisions while simTime < this
  blinkPhase: number;
}

export interface Bullet {
  pos: Vec;
  vel: Vec;
  bornAt: number; // sim time
}

export interface SaucerBullet {
  pos: Vec;
  vel: Vec;
  bornAt: number;
}

export interface Torpedo {
  pos: Vec;
  heading: number; // degrees
  bornAt: number;
  targetLock: boolean;
}

export interface Rock {
  id: number;
  pos: Vec;
  vel: Vec;
  size: RockSize;
  radius: number;
  health: number;
  maxHealth: number;
  spin: number; // deg/s cosmetic
  angle: number; // current rotation, deg
  shape: number[]; // per-vertex radius jitter factors, fixed at creation
  hitFlashUntil: number; // sim time
}

export interface Saucer {
  pos: Vec;
  vel: Vec;
  bornAt: number;
  distanceTraveled: number;
  weaveTimer: number;
  lastFireAt: number;
  vDir: number; // +1 or -1 vertical weave direction
}

let nextRockId = 1;
export function allocRockId(): number {
  return nextRockId++;
}
