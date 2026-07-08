import { Vec, add, fromAngle, randRange, scale } from "./vec";

export interface Particle {
  pos: Vec;
  vel: Vec;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export function spawnBurst(
  particles: Particle[],
  pos: Vec,
  color: string,
  count: number,
  speedMin: number,
  speedMax: number,
): void {
  for (let i = 0; i < count; i++) {
    const dir = fromAngle(randRange(0, 360));
    const speed = randRange(speedMin, speedMax);
    const life = randRange(0.3, 0.8);
    particles.push({
      pos: { ...pos },
      vel: scale(dir, speed),
      life,
      maxLife: life,
      color,
      size: randRange(1.5, 3.5),
    });
  }
}

export function updateParticles(particles: Particle[], dt: number): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.pos = add(p.pos, scale(p.vel, dt));
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}
