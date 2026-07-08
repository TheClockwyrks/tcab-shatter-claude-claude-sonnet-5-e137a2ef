import {
  FIELD_H,
  FIELD_W,
  ROCK_SPECS,
  RockSize,
  STAR_POS,
  WAVE_SPEED_SCALE_CAP,
  WAVE_SPEED_SCALE_PER_WAVE,
} from "./constants";
import { allocRockId, Rock } from "./entities";
import { fromAngle, randRange, scale, Vec, wrappedDistance } from "./vec";

function randomShape(): number[] {
  const vertexCount = 9 + Math.floor(Math.random() * 4); // 9..12
  const shape: number[] = [];
  for (let i = 0; i < vertexCount; i++) {
    shape.push(randRange(0.72, 1.08));
  }
  return shape;
}

export function makeRock(size: RockSize, pos: Vec, vel: Vec, health?: number): Rock {
  const spec = ROCK_SPECS[size];
  return {
    id: allocRockId(),
    pos: { ...pos },
    vel: { ...vel },
    size,
    radius: spec.radius,
    health: health ?? spec.health,
    maxHealth: spec.health,
    spin: randRange(-40, 40),
    angle: randRange(0, 360),
    shape: randomShape(),
    hitFlashUntil: 0,
  };
}

function randomVelocity(speed: number): Vec {
  const dir = fromAngle(randRange(0, 360));
  return scale(dir, speed);
}

/** Random point at least minDistShip from ship and minDistStar from the star. */
function randomSpawnPoint(shipPos: Vec, minDistShip: number, minDistStar: number): Vec {
  for (let attempt = 0; attempt < 200; attempt++) {
    const p = { x: randRange(0, FIELD_W), y: randRange(0, FIELD_H) };
    if (wrappedDistance(p, shipPos) < minDistShip) continue;
    if (wrappedDistance(p, STAR_POS) < minDistStar) continue;
    return p;
  }
  return { x: 0, y: 0 };
}

export function waveSpeedScale(wave: number): number {
  return 1 + Math.min(WAVE_SPEED_SCALE_PER_WAVE * (wave - 1), WAVE_SPEED_SCALE_CAP);
}

export function spawnWave(wave: number, shipPos: Vec): Rock[] {
  const count = 3 + wave;
  const scaleFactor = waveSpeedScale(wave);
  const rocks: Rock[] = [];
  for (let i = 0; i < count; i++) {
    const pos = randomSpawnPoint(shipPos, 300, 200);
    const spec = ROCK_SPECS.large;
    const speed = randRange(spec.speedMin, spec.speedMax) * scaleFactor;
    rocks.push(makeRock("large", pos, randomVelocity(speed)));
  }
  return rocks;
}

/** New same-size rock re-entering from off-screen after being pulled into the star. */
export function recycleRock(size: RockSize): Rock {
  const spec = ROCK_SPECS[size];
  const speed = randRange(spec.speedMin, spec.speedMax);
  const edge = Math.floor(Math.random() * 4);
  let pos: Vec;
  let inward: Vec;
  const margin = spec.radius + 4;
  switch (edge) {
    case 0: // left
      pos = { x: -margin, y: randRange(0, FIELD_H) };
      inward = { x: 1, y: 0 };
      break;
    case 1: // right
      pos = { x: FIELD_W + margin, y: randRange(0, FIELD_H) };
      inward = { x: -1, y: 0 };
      break;
    case 2: // top
      pos = { x: randRange(0, FIELD_W), y: -margin };
      inward = { x: 0, y: 1 };
      break;
    default: // bottom
      pos = { x: randRange(0, FIELD_W), y: FIELD_H + margin };
      inward = { x: 0, y: -1 };
      break;
  }
  // Add a little lateral spread so recycled rocks don't all fly in dead straight.
  const jitterAngle = randRange(-25, 25);
  const dir = fromAngle(angleOfUnit(inward) + jitterAngle);
  return makeRock(size, pos, scale(dir, speed));
}

function angleOfUnit(v: Vec): number {
  return (Math.atan2(v.y, v.x) * 180) / Math.PI;
}

const SPLIT_ORDER: Record<RockSize, RockSize | null> = {
  large: "medium",
  medium: "small",
  small: null,
};

export function splitSizeOf(size: RockSize): RockSize | null {
  return SPLIT_ORDER[size];
}
