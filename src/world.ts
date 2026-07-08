import { LIVES_START, SAFE_FACING, SAFE_POINT, SAUCER_FIRST_SPAWN } from "./constants";
import { Bullet, Rock, Saucer, SaucerBullet, Ship, Torpedo } from "./entities";
import { Particle } from "./particles";
import { spawnWave } from "./spawn";

export interface World {
  ship: Ship;
  bullets: Bullet[];
  rocks: Rock[];
  saucer: Saucer | null;
  saucerBullets: SaucerBullet[];
  torpedo: Torpedo | null;
  torpedoReady: boolean;
  torpedoRechargeStart: number | null;
  lastPlayerFireAt: number;
  score: number;
  lives: number;
  wave: number;
  nextExtraLifeScore: number;
  waveBannerUntil: number;
  waveBannerWave: number;
  nextSaucerAt: number;
  simTime: number;
  gameOver: boolean;
  deathAt: number | null;
  extraLifeBannerUntil: number;
  waveTransitioning: boolean;
  particles: Particle[];
}

function freshShip(invulnerableUntil = 2.5): Ship {
  return {
    pos: { ...SAFE_POINT },
    vel: { x: 0, y: 0 },
    facing: SAFE_FACING,
    thrusting: false,
    alive: true,
    invulnerableUntil,
    blinkPhase: 0,
  };
}

export function newWorld(): World {
  const ship = freshShip();
  const world: World = {
    ship,
    bullets: [],
    rocks: spawnWave(1, ship.pos),
    saucer: null,
    saucerBullets: [],
    torpedo: null,
    torpedoReady: true,
    torpedoRechargeStart: null,
    lastPlayerFireAt: -999,
    score: 0,
    lives: LIVES_START,
    wave: 1,
    nextExtraLifeScore: 10_000,
    waveBannerUntil: 0,
    waveBannerWave: 1,
    nextSaucerAt: SAUCER_FIRST_SPAWN,
    simTime: 0,
    gameOver: false,
    deathAt: null,
    extraLifeBannerUntil: 0,
    waveTransitioning: false,
    particles: [],
  };
  return world;
}

export function respawnShip(world: World): void {
  world.ship = freshShip(world.simTime + 2.5);
}
