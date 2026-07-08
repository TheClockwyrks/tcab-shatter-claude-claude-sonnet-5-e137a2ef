import {
  BULLET_RADIUS,
  CORE_RADIUS,
  FIELD_H,
  FIELD_W,
  FONT_STACK,
  HALO_RADIUS,
  PALETTE,
  SAUCER_RADIUS,
  SHIP_RADIUS,
  STAR_POS,
  TORPEDO_RADIUS,
} from "./constants";
import { Rock, Saucer, SaucerBullet, Ship, Torpedo } from "./entities";
import { Particle } from "./particles";
import { Vec, fromAngle } from "./vec";
import { World } from "./world";

export function forEachWrapped(pos: Vec, radius: number, cb: (x: number, y: number) => void): void {
  const offsetsX = [0];
  if (pos.x - radius < 0) offsetsX.push(FIELD_W);
  if (pos.x + radius > FIELD_W) offsetsX.push(-FIELD_W);
  const offsetsY = [0];
  if (pos.y - radius < 0) offsetsY.push(FIELD_H);
  if (pos.y + radius > FIELD_H) offsetsY.push(-FIELD_H);
  for (const ox of offsetsX) {
    for (const oy of offsetsY) {
      cb(pos.x + ox, pos.y + oy);
    }
  }
}

export function clearField(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = PALETTE.background;
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
}

export function drawStar(ctx: CanvasRenderingContext2D): void {
  const grad = ctx.createRadialGradient(
    STAR_POS.x,
    STAR_POS.y,
    CORE_RADIUS * 0.4,
    STAR_POS.x,
    STAR_POS.y,
    HALO_RADIUS,
  );
  grad.addColorStop(0, "rgba(255, 123, 61, 0.55)");
  grad.addColorStop(0.35, "rgba(255, 123, 61, 0.28)");
  grad.addColorStop(1, "rgba(255, 123, 61, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(STAR_POS.x, STAR_POS.y, HALO_RADIUS, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.shadowColor = PALETTE.starCore;
  ctx.shadowBlur = 28;
  ctx.fillStyle = PALETTE.starCore;
  ctx.beginPath();
  ctx.arc(STAR_POS.x, STAR_POS.y, CORE_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function shipPath(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-13, 11);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-13, -11);
  ctx.closePath();
}

export function drawShip(ctx: CanvasRenderingContext2D, ship: Ship, simTime: number): void {
  if (!ship.alive) return;
  const invuln = simTime < ship.invulnerableUntil;
  if (invuln && Math.floor(simTime * 8) % 2 === 0) return; // blink

  forEachWrapped(ship.pos, SHIP_RADIUS, (x, y) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((ship.facing * Math.PI) / 180);

    if (ship.thrusting) {
      const flicker = 0.7 + Math.random() * 0.3;
      ctx.save();
      ctx.shadowColor = PALETTE.thrust;
      ctx.shadowBlur = 14;
      ctx.fillStyle = PALETTE.thrust;
      ctx.beginPath();
      ctx.moveTo(-7, -5);
      ctx.lineTo(-7 - 16 * flicker, 0);
      ctx.lineTo(-7, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.shadowColor = PALETTE.ship;
    ctx.shadowBlur = invuln ? 20 : 12;
    ctx.strokeStyle = PALETTE.ship;
    ctx.lineWidth = 2;
    shipPath(ctx);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  });
}

function rockColor(rock: Rock, simTime: number): { stroke: string; blur: number } {
  const damage = 1 - rock.health / rock.maxHealth;
  if (simTime < rock.hitFlashUntil) {
    return { stroke: "#ffffff", blur: 22 };
  }
  const blur = 6 + damage * 12;
  if (damage <= 0) return { stroke: PALETTE.rock, blur };
  // Brighten toward white as damage accrues.
  const r = Math.round(0x9a + (0xff - 0x9a) * damage);
  const g = Math.round(0xa7 + (0xff - 0xa7) * damage);
  const b = Math.round(0xbd + (0xff - 0xbd) * damage);
  return { stroke: `rgb(${r}, ${g}, ${b})`, blur };
}

export function drawRock(ctx: CanvasRenderingContext2D, rock: Rock, simTime: number): void {
  const { stroke, blur } = rockColor(rock, simTime);
  const damage = 1 - rock.health / rock.maxHealth;

  forEachWrapped(rock.pos, rock.radius, (x, y) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rock.angle * Math.PI) / 180);
    ctx.shadowColor = stroke;
    ctx.shadowBlur = blur;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const n = rock.shape.length;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = rock.radius * rock.shape[i];
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    if (damage > 0.01) {
      // Crack lines hint at accumulated damage.
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 1;
      const cracks = damage > 0.6 ? 3 : 2;
      for (let c = 0; c < cracks; c++) {
        const a1 = (c / cracks) * Math.PI * 2 + rock.angle * 0.01;
        const r1 = rock.radius * 0.15;
        const r2 = rock.radius * rock.shape[c % n] * 0.9;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
        ctx.lineTo(Math.cos(a1 + 0.4) * r2, Math.sin(a1 + 0.4) * r2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  });
}

export function drawBullet(ctx: CanvasRenderingContext2D, pos: Vec): void {
  forEachWrapped(pos, BULLET_RADIUS, (x, y) => {
    ctx.save();
    ctx.shadowColor = PALETTE.bullet;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.bullet;
    ctx.beginPath();
    ctx.arc(x, y, BULLET_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

export function drawSaucerBullet(ctx: CanvasRenderingContext2D, b: SaucerBullet): void {
  forEachWrapped(b.pos, BULLET_RADIUS, (x, y) => {
    ctx.save();
    ctx.shadowColor = PALETTE.saucer;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.saucer;
    ctx.beginPath();
    ctx.arc(x, y, BULLET_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

export function drawTorpedo(ctx: CanvasRenderingContext2D, t: Torpedo): void {
  forEachWrapped(t.pos, TORPEDO_RADIUS, (x, y) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((t.heading * Math.PI) / 180);

    const back = fromAngle(180);
    ctx.save();
    ctx.strokeStyle = "rgba(184, 255, 92, 0.55)";
    ctx.shadowColor = PALETTE.torpedo;
    ctx.shadowBlur = 8;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(-6 + back.x * 18, back.y * 18);
    ctx.stroke();
    ctx.restore();

    ctx.shadowColor = PALETTE.torpedo;
    ctx.shadowBlur = 14;
    ctx.fillStyle = PALETTE.torpedo;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-4, -3.5);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-4, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
}

export function drawSaucer(ctx: CanvasRenderingContext2D, s: Saucer): void {
  forEachWrapped(s.pos, SAUCER_RADIUS, (x, y) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = PALETTE.saucer;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = PALETTE.saucer;
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.ellipse(0, 2, SAUCER_RADIUS, SAUCER_RADIUS * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, -1, SAUCER_RADIUS * 0.5, SAUCER_RADIUS * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  });
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(p.pos.x, p.pos.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawField(ctx: CanvasRenderingContext2D, world: World): void {
  clearField(ctx);
  drawStar(ctx);
  drawParticles(ctx, world.particles);
  for (const r of world.rocks) drawRock(ctx, r, world.simTime);
  for (const b of world.bullets) drawBullet(ctx, b.pos);
  for (const sb of world.saucerBullets) drawSaucerBullet(ctx, sb);
  if (world.torpedo) drawTorpedo(ctx, world.torpedo);
  if (world.saucer) drawSaucer(ctx, world.saucer);
  drawShip(ctx, world.ship, world.simTime);
}

// ---- HUD ----

function setFont(ctx: CanvasRenderingContext2D, size: number, weight = "700"): void {
  ctx.font = `${weight} ${size}px ${FONT_STACK}`;
  ctx.textBaseline = "top";
}

function drawLifeGlyph(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.shadowColor = PALETTE.ship;
  ctx.shadowBlur = 8;
  ctx.strokeStyle = PALETTE.ship;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-8, 6.5);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, -6.5);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

export function drawHUD(ctx: CanvasRenderingContext2D, world: World, warhead: boolean): void {
  ctx.save();
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.shadowColor = "rgba(230, 237, 243, 0.35)";
  ctx.shadowBlur = 6;
  setFont(ctx, 44, "700");
  ctx.textAlign = "left";
  ctx.fillText(String(world.score), 40, 24);
  ctx.restore();

  const reserve = Math.max(0, world.lives - 1);
  for (let i = 0; i < reserve; i++) {
    drawLifeGlyph(ctx, 60 + i * 34, 100);
  }

  if (warhead) {
    const glyphX = 58;
    const glyphY = 148;
    const ready = world.torpedoReady;
    const frac = ready
      ? 1
      : world.torpedoRechargeStart !== null
        ? Math.min(1, (world.simTime - world.torpedoRechargeStart) / 10)
        : 0;

    ctx.save();
    ctx.globalAlpha = ready ? 1 : 0.45;
    ctx.translate(glyphX, glyphY);
    ctx.shadowColor = PALETTE.torpedo;
    ctx.shadowBlur = ready ? 10 : 0;
    ctx.fillStyle = PALETTE.torpedo;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-6, -4.5);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-6, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const barX = 78;
    const barY = 142;
    const barW = 64;
    const barH = 8;
    ctx.save();
    ctx.strokeStyle = PALETTE.textFaint;
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);
    ctx.fillStyle = ready ? PALETTE.torpedo : "rgba(184, 255, 92, 0.55)";
    if (ready) {
      ctx.shadowColor = PALETTE.torpedo;
      ctx.shadowBlur = 8;
    }
    ctx.fillRect(barX + 1, barY + 1, Math.max(0, (barW - 2) * frac), barH - 2);
    ctx.restore();
  }

  if (world.simTime < world.extraLifeBannerUntil) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.thrust;
    ctx.shadowColor = PALETTE.thrust;
    ctx.shadowBlur = 10;
    setFont(ctx, 26, "700");
    ctx.fillText("EXTRA LIFE", FIELD_W / 2, 90);
    ctx.restore();
  }

  if (world.waveTransitioning && world.simTime < world.waveBannerUntil) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.textPrimary;
    ctx.shadowColor = PALETTE.ship;
    ctx.shadowBlur = 12;
    setFont(ctx, 40, "700");
    ctx.fillText(`WAVE ${world.waveBannerWave}`, FIELD_W / 2, FIELD_H / 2 - 20);
    ctx.restore();
  }
}
