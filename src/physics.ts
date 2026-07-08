import {
  BULLET_COOLDOWN,
  BULLET_LIFETIME,
  BULLET_MAX_ONSCREEN,
  BULLET_MUZZLE_SPEED,
  BULLET_RADIUS,
  CORE_RADIUS,
  DEATH_PAUSE,
  EXTRA_LIFE_THRESHOLD,
  GRAVITY_MU,
  GRAVITY_SOFTEN,
  ROCK_SPECS,
  SAUCER_AIM_ERROR_DEG,
  SAUCER_AVOID_RADIUS,
  SAUCER_BULLET_LIFETIME,
  SAUCER_BULLET_SPEED,
  SAUCER_FIRE_PERIOD,
  SAUCER_MAX_DISTANCE,
  SAUCER_MAX_LIFETIME,
  SAUCER_RADIUS,
  SAUCER_RESPAWN_MAX,
  SAUCER_RESPAWN_MIN,
  SAUCER_SCORE,
  SAUCER_SPEED,
  SAUCER_WEAVE_PERIOD,
  SHIP_DRAG_HALF_LIFE,
  SHIP_RADIUS,
  SHIP_ROTATE_SPEED,
  SHIP_SPEED_CAP,
  SHIP_THRUST_ACCEL,
  SPLIT_KICK_BULLET,
  SPLIT_KICK_TORPEDO,
  TORPEDO_CONE_DEG,
  TORPEDO_LIFETIME,
  TORPEDO_RADIUS,
  TORPEDO_RECHARGE,
  TORPEDO_SPEED,
  TORPEDO_TURN_RATE,
  WAVE_BANNER_DURATION,
  STAR_POS,
} from "./constants";
import { Rock, Saucer, SaucerBullet } from "./entities";
import { Keys } from "./input";
import { spawnBurst, updateParticles } from "./particles";
import { makeRock, recycleRock, splitSizeOf, spawnWave } from "./spawn";
import {
  Vec,
  angleDelta,
  angleOf,
  fromAngle,
  length,
  normalize,
  randRange,
  scale,
  sub,
  wrapPosition,
  wrappedDelta,
  wrappedDistance,
} from "./vec";
import { respawnShip, World } from "./world";

export type GameEvent =
  | "fire"
  | "torpedoFire"
  | "shatter"
  | "hit"
  | "saucerKill"
  | "saucerSpawn"
  | "shipDeath"
  | "extraLife"
  | "waveStart"
  | "coreAbsorb";

function gravityAccel(pos: Vec): Vec {
  const toStar = sub(STAR_POS, pos);
  const d = length(toStar);
  const dEff = Math.max(d, GRAVITY_SOFTEN);
  const aMag = GRAVITY_MU / (dEff * dEff);
  return scale(normalize(toStar), aMag);
}

function applyGravityBody(pos: Vec, vel: Vec, dt: number): void {
  const a = gravityAccel(pos);
  vel.x += a.x * dt;
  vel.y += a.y * dt;
  pos.x += vel.x * dt;
  pos.y += vel.y * dt;
  wrapPosition(pos);
}

function updateShip(world: World, dt: number, events: GameEvent[]): void {
  const ship = world.ship;
  if (!ship.alive) return;

  if (Keys.left()) ship.facing -= SHIP_ROTATE_SPEED * dt;
  if (Keys.right()) ship.facing += SHIP_ROTATE_SPEED * dt;
  ship.facing = ((ship.facing % 360) + 360) % 360;

  ship.thrusting = Keys.thrust();
  if (ship.thrusting) {
    const dir = fromAngle(ship.facing);
    ship.vel.x += dir.x * SHIP_THRUST_ACCEL * dt;
    ship.vel.y += dir.y * SHIP_THRUST_ACCEL * dt;
  }

  const speed = length(ship.vel);
  if (speed > SHIP_SPEED_CAP) {
    const s = SHIP_SPEED_CAP / speed;
    ship.vel.x *= s;
    ship.vel.y *= s;
  }

  const dragFactor = Math.pow(0.5, dt / SHIP_DRAG_HALF_LIFE);
  ship.vel.x *= dragFactor;
  ship.vel.y *= dragFactor;

  ship.pos.x += ship.vel.x * dt;
  ship.pos.y += ship.vel.y * dt;
  wrapPosition(ship.pos);

  // Solid, non-lethal star core: slide along the surface.
  const toShip = sub(ship.pos, STAR_POS);
  const dist = length(toShip);
  const minDist = CORE_RADIUS + SHIP_RADIUS;
  if (dist < minDist && dist > 1e-6) {
    const dir = normalize(toShip);
    ship.pos.x = STAR_POS.x + dir.x * minDist;
    ship.pos.y = STAR_POS.y + dir.y * minDist;
    const radial = ship.vel.x * dir.x + ship.vel.y * dir.y;
    if (radial < 0) {
      ship.vel.x -= dir.x * radial;
      ship.vel.y -= dir.y * radial;
    }
  }

  // Fire primary bullets.
  if (Keys.fire() && world.simTime - world.lastPlayerFireAt >= BULLET_COOLDOWN) {
    if (world.bullets.length < BULLET_MAX_ONSCREEN) {
      world.lastPlayerFireAt = world.simTime;
      const dir = fromAngle(ship.facing);
      const nose = { x: ship.pos.x + dir.x * 17, y: ship.pos.y + dir.y * 17 };
      world.bullets.push({
        pos: nose,
        vel: { x: ship.vel.x + dir.x * BULLET_MUZZLE_SPEED, y: ship.vel.y + dir.y * BULLET_MUZZLE_SPEED },
        bornAt: world.simTime,
      });
      events.push("fire");
    }
  }

  // Fire torpedo.
  if (Keys.torpedoPressed() && world.torpedoReady && world.torpedo === null) {
    world.torpedoReady = false;
    world.torpedoRechargeStart = world.simTime;
    const dir = fromAngle(ship.facing);
    const nose = { x: ship.pos.x + dir.x * 17, y: ship.pos.y + dir.y * 17 };
    world.torpedo = { pos: nose, heading: ship.facing, bornAt: world.simTime, targetLock: false };
    events.push("torpedoFire");
  }

  if (!world.torpedoReady && world.torpedoRechargeStart !== null) {
    if (world.simTime - world.torpedoRechargeStart >= TORPEDO_RECHARGE) {
      world.torpedoReady = true;
      world.torpedoRechargeStart = null;
    }
  }
}

function updateBullets(world: World, dt: number): void {
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    applyGravityBody(b.pos, b.vel, dt);
    if (world.simTime - b.bornAt >= BULLET_LIFETIME) {
      world.bullets.splice(i, 1);
    }
  }
}

function updateSaucerBullets(world: World, dt: number): void {
  for (let i = world.saucerBullets.length - 1; i >= 0; i--) {
    const b = world.saucerBullets[i];
    applyGravityBody(b.pos, b.vel, dt);
    if (world.simTime - b.bornAt >= SAUCER_BULLET_LIFETIME) {
      world.saucerBullets.splice(i, 1);
    }
  }
}

function updateRocks(world: World, dt: number): void {
  for (const r of world.rocks) {
    applyGravityBody(r.pos, r.vel, dt);
    r.angle = (r.angle + r.spin * dt) % 360;
  }
}

function saucerSteer(saucer: Saucer, dt: number): void {
  const toSaucer = sub(saucer.pos, STAR_POS);
  const dist = length(toSaucer);
  if (dist < SAUCER_AVOID_RADIUS) {
    const away = normalize(toSaucer);
    const target = scale(away, SAUCER_SPEED);
    const steer = Math.min(1, dt * 4);
    saucer.vel.x += (target.x - saucer.vel.x) * steer;
    saucer.vel.y += (target.y - saucer.vel.y) * steer;
  }
}

function spawnSaucer(world: World): void {
  const fromLeft = Math.random() < 0.5;
  const y = randRange(40, 680);
  const pos: Vec = fromLeft ? { x: -30, y } : { x: 1310, y };
  const dirX = fromLeft ? 1 : -1;
  const vDir = Math.random() < 0.5 ? 1 : -1;
  world.saucer = {
    pos,
    vel: { x: dirX * SAUCER_SPEED, y: vDir * 55 },
    bornAt: world.simTime,
    distanceTraveled: 0,
    weaveTimer: randRange(0.7, SAUCER_WEAVE_PERIOD + 0.3),
    lastFireAt: world.simTime + 0.4,
    vDir,
  };
}

function updateSaucer(world: World, dt: number, events: GameEvent[]): void {
  if (world.saucer === null) {
    if (world.ship.alive && world.simTime >= world.nextSaucerAt) {
      spawnSaucer(world);
      events.push("saucerSpawn");
    }
    return;
  }
  const s = world.saucer;

  s.weaveTimer -= dt;
  if (s.weaveTimer <= 0) {
    s.vDir *= -1;
    s.weaveTimer = randRange(0.7, SAUCER_WEAVE_PERIOD + 0.3);
    s.vel.y = s.vDir * randRange(40, 80);
  }
  saucerSteer(s, dt);

  const stepDist = length(s.vel) * dt;
  s.distanceTraveled += stepDist;
  s.pos.x += s.vel.x * dt;
  s.pos.y += s.vel.y * dt;
  wrapPosition(s.pos);

  if (world.ship.alive && world.simTime - s.lastFireAt >= SAUCER_FIRE_PERIOD) {
    s.lastFireAt = world.simTime;
    const toShip = wrappedDelta(s.pos, world.ship.pos);
    const baseAngle = angleOf(toShip);
    const aimed = baseAngle + randRange(-SAUCER_AIM_ERROR_DEG, SAUCER_AIM_ERROR_DEG);
    const dir = fromAngle(aimed);
    const bullet: SaucerBullet = {
      pos: { ...s.pos },
      vel: { x: dir.x * SAUCER_BULLET_SPEED + s.vel.x, y: dir.y * SAUCER_BULLET_SPEED + s.vel.y },
      bornAt: world.simTime,
    };
    world.saucerBullets.push(bullet);
  }

  const age = world.simTime - s.bornAt;
  if (s.distanceTraveled >= SAUCER_MAX_DISTANCE || age >= SAUCER_MAX_LIFETIME) {
    world.saucer = null;
    world.nextSaucerAt = world.simTime + randRange(SAUCER_RESPAWN_MIN, SAUCER_RESPAWN_MAX);
  }
}

function findTorpedoTarget(
  pos: Vec,
  heading: number,
  rocks: Rock[],
  saucer: Saucer | null,
): Vec | null {
  let best: Vec | null = null;
  let bestDist = Infinity;
  for (const r of rocks) {
    const delta = wrappedDelta(pos, r.pos);
    const dist = length(delta);
    const bearing = angleOf(delta);
    if (Math.abs(angleDelta(heading, bearing)) <= TORPEDO_CONE_DEG && dist < bestDist) {
      bestDist = dist;
      best = r.pos;
    }
  }
  if (saucer) {
    const delta = wrappedDelta(pos, saucer.pos);
    const dist = length(delta);
    const bearing = angleOf(delta);
    if (Math.abs(angleDelta(heading, bearing)) <= TORPEDO_CONE_DEG && dist < bestDist) {
      bestDist = dist;
      best = saucer.pos;
    }
  }
  return best;
}

function updateTorpedo(world: World, dt: number): void {
  const t = world.torpedo;
  if (!t) return;

  const target = findTorpedoTarget(t.pos, t.heading, world.rocks, world.saucer);
  t.targetLock = target !== null;
  if (target) {
    const delta = wrappedDelta(t.pos, target);
    const desired = angleOf(delta);
    const diff = angleDelta(t.heading, desired);
    const maxTurn = TORPEDO_TURN_RATE * dt;
    t.heading += Math.max(-maxTurn, Math.min(maxTurn, diff));
    t.heading = ((t.heading % 360) + 360) % 360;
  }

  const dir = fromAngle(t.heading);
  t.pos.x += dir.x * TORPEDO_SPEED * dt;
  t.pos.y += dir.y * TORPEDO_SPEED * dt;
  wrapPosition(t.pos);

  if (world.simTime - t.bornAt >= TORPEDO_LIFETIME) {
    world.torpedo = null;
    return;
  }
  if (wrappedDistance(t.pos, STAR_POS) < CORE_RADIUS + TORPEDO_RADIUS) {
    world.torpedo = null;
  }
}

function splitRockInto(rock: Rock, travelDir: Vec, kickSpeed: number): Rock[] {
  const childSize = splitSizeOf(rock.size);
  if (!childSize) return [];
  const perp = { x: -travelDir.y, y: travelDir.x };
  const fragA = makeRock(childSize, rock.pos, {
    x: rock.vel.x + perp.x * kickSpeed,
    y: rock.vel.y + perp.y * kickSpeed,
  });
  const fragB = makeRock(childSize, rock.pos, {
    x: rock.vel.x - perp.x * kickSpeed,
    y: rock.vel.y - perp.y * kickSpeed,
  });
  return [fragA, fragB];
}

function killRock(world: World, index: number, travelDir: Vec, kickSpeed: number, events: GameEvent[]): void {
  const rock = world.rocks[index];
  world.score += ROCK_SPECS[rock.size].score;
  const fragments = splitRockInto(rock, travelDir, kickSpeed);
  spawnBurst(world.particles, rock.pos, "#9aa7bd", 10, 30, 140);
  world.rocks.splice(index, 1, ...fragments);
  events.push("shatter");
}

function resolveCollisions(world: World, events: GameEvent[]): void {
  // Bullets vs rocks / saucer / core.
  for (let bi = world.bullets.length - 1; bi >= 0; bi--) {
    const b = world.bullets[bi];
    let consumed = false;

    for (let ri = world.rocks.length - 1; ri >= 0 && !consumed; ri--) {
      const r = world.rocks[ri];
      if (wrappedDistance(b.pos, r.pos) <= BULLET_RADIUS + r.radius) {
        r.health -= 1;
        if (r.health <= 0) {
          killRock(world, ri, normalize(b.vel), SPLIT_KICK_BULLET, events);
        } else {
          r.hitFlashUntil = world.simTime + 0.1;
          events.push("hit");
        }
        world.bullets.splice(bi, 1);
        consumed = true;
      }
    }
    if (consumed) continue;

    if (world.saucer && wrappedDistance(b.pos, world.saucer.pos) <= BULLET_RADIUS + SAUCER_RADIUS) {
      spawnBurst(world.particles, world.saucer.pos, "#ff5c8a", 16, 40, 180);
      world.saucer = null;
      world.nextSaucerAt = world.simTime + randRange(SAUCER_RESPAWN_MIN, SAUCER_RESPAWN_MAX);
      world.score += SAUCER_SCORE;
      world.bullets.splice(bi, 1);
      events.push("saucerKill");
      continue;
    }

    if (wrappedDistance(b.pos, STAR_POS) <= BULLET_RADIUS + CORE_RADIUS) {
      world.bullets.splice(bi, 1);
    }
  }

  // Torpedo vs rocks / saucer / core.
  if (world.torpedo) {
    const t = world.torpedo;
    let consumed = false;
    for (let ri = world.rocks.length - 1; ri >= 0 && !consumed; ri--) {
      const r = world.rocks[ri];
      if (wrappedDistance(t.pos, r.pos) <= TORPEDO_RADIUS + r.radius) {
        killRock(world, ri, fromAngle(t.heading), SPLIT_KICK_TORPEDO, events);
        world.torpedo = null;
        consumed = true;
      }
    }
    if (!consumed && world.torpedo && world.saucer) {
      if (wrappedDistance(t.pos, world.saucer.pos) <= TORPEDO_RADIUS + SAUCER_RADIUS) {
        spawnBurst(world.particles, world.saucer.pos, "#ff5c8a", 16, 40, 180);
        world.saucer = null;
        world.nextSaucerAt = world.simTime + randRange(SAUCER_RESPAWN_MIN, SAUCER_RESPAWN_MAX);
        world.score += SAUCER_SCORE;
        world.torpedo = null;
        events.push("saucerKill");
      }
    }
  }

  // Rocks vs star core: recycle.
  for (let ri = world.rocks.length - 1; ri >= 0; ri--) {
    const r = world.rocks[ri];
    if (wrappedDistance(r.pos, STAR_POS) <= CORE_RADIUS + r.radius) {
      spawnBurst(world.particles, r.pos, "#ff7b3d", 6, 20, 60);
      world.rocks.splice(ri, 1, recycleRock(r.size));
    }
  }

  // Ship vs hazards.
  const ship = world.ship;
  if (ship.alive && world.simTime >= ship.invulnerableUntil) {
    let hit = false;
    for (const r of world.rocks) {
      if (wrappedDistance(ship.pos, r.pos) <= SHIP_RADIUS + r.radius) {
        hit = true;
        break;
      }
    }
    if (!hit && world.saucer && wrappedDistance(ship.pos, world.saucer.pos) <= SHIP_RADIUS + SAUCER_RADIUS) {
      hit = true;
    }
    if (!hit) {
      for (let sbi = world.saucerBullets.length - 1; sbi >= 0; sbi--) {
        const sb = world.saucerBullets[sbi];
        if (wrappedDistance(ship.pos, sb.pos) <= SHIP_RADIUS + BULLET_RADIUS) {
          world.saucerBullets.splice(sbi, 1);
          hit = true;
          break;
        }
      }
    }
    if (hit) {
      ship.alive = false;
      world.lives -= 1;
      world.deathAt = world.simTime;
      spawnBurst(world.particles, ship.pos, "#6cf0ff", 22, 40, 220);
      events.push("shipDeath");
      if (world.lives <= 0) {
        world.gameOver = true;
      }
    }
  }

  // Saucer bullets vs star core.
  for (let sbi = world.saucerBullets.length - 1; sbi >= 0; sbi--) {
    const sb = world.saucerBullets[sbi];
    if (wrappedDistance(sb.pos, STAR_POS) <= BULLET_RADIUS + CORE_RADIUS) {
      world.saucerBullets.splice(sbi, 1);
    }
  }
}

function updateWaves(world: World, events: GameEvent[]): void {
  if (world.rocks.length === 0 && !world.waveTransitioning && !world.gameOver) {
    world.waveTransitioning = true;
    world.wave += 1;
    world.waveBannerWave = world.wave;
    world.waveBannerUntil = world.simTime + WAVE_BANNER_DURATION;
  }
  if (world.waveTransitioning && world.simTime >= world.waveBannerUntil) {
    world.rocks = spawnWave(world.wave, world.ship.pos);
    world.waveTransitioning = false;
    events.push("waveStart");
  }
}

function updateExtraLife(world: World, events: GameEvent[]): void {
  if (world.score >= world.nextExtraLifeScore) {
    world.lives += 1;
    world.extraLifeBannerUntil = world.simTime + 2.0;
    world.nextExtraLifeScore += EXTRA_LIFE_THRESHOLD;
    events.push("extraLife");
  }
}

function updateRespawn(world: World): void {
  if (!world.ship.alive && !world.gameOver && world.deathAt !== null) {
    if (world.simTime - world.deathAt >= DEATH_PAUSE) {
      respawnShip(world);
    }
  }
}

export function stepWorld(world: World, dt: number): GameEvent[] {
  const events: GameEvent[] = [];
  world.simTime += dt;

  updateShip(world, dt, events);
  updateBullets(world, dt);
  updateSaucerBullets(world, dt);
  updateRocks(world, dt);
  updateSaucer(world, dt, events);
  updateTorpedo(world, dt);
  updateParticles(world.particles, dt);

  resolveCollisions(world, events);
  updateWaves(world, events);
  updateExtraLife(world, events);
  updateRespawn(world);

  return events;
}
