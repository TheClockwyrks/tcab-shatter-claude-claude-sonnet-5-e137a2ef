import { FIELD_H, FIELD_W, FONT_STACK, PALETTE } from "./constants";
import { drawStar } from "./render";

function setFont(ctx: CanvasRenderingContext2D, size: number, weight = "700"): void {
  ctx.font = `${weight} ${size}px ${FONT_STACK}`;
  ctx.textBaseline = "alphabetic";
}

function glowText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  blur: number,
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.fillText(text, x, y);
  ctx.restore();
}

const DECOR_ROCKS: { x: number; y: number; r: number; sides: number }[] = [
  { x: 172, y: 150, r: 46, sides: 8 },
  { x: 1110, y: 180, r: 32, sides: 7 },
  { x: 210, y: 590, r: 36, sides: 8 },
  { x: 1080, y: 600, r: 30, sides: 7 },
];

function drawDecorRock(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, sides: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = PALETTE.textFaint;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawDecorShip(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.translate(305, 469);
  ctx.rotate((-40 * Math.PI) / 180);
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = PALETTE.ship;
  ctx.shadowColor = PALETTE.ship;
  ctx.shadowBlur = 8;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-13, 11);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-13, -11);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

export function drawFieldDecor(ctx: CanvasRenderingContext2D, starAlpha = 0.5): void {
  ctx.fillStyle = PALETTE.background;
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  if (starAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = starAlpha;
    drawStar(ctx);
    ctx.restore();
  }
  for (const r of DECOR_ROCKS) drawDecorRock(ctx, r.x, r.y, r.r, r.sides);
  drawDecorShip(ctx);
}

export interface MenuItem {
  label: string;
}

function drawMenu(
  ctx: CanvasRenderingContext2D,
  items: MenuItem[],
  selected: number,
  centerX: number,
  startY: number,
  gap: number,
): void {
  setFont(ctx, 26, "600");
  ctx.textAlign = "center";
  items.forEach((item, i) => {
    const y = startY + i * gap;
    if (i === selected) {
      glowText(ctx, item.label, centerX, y, PALETTE.textPrimary, 10);
      ctx.save();
      ctx.fillStyle = PALETTE.ship;
      ctx.shadowColor = PALETTE.ship;
      ctx.shadowBlur = 10;
      const w = ctx.measureText(item.label).width;
      ctx.fillText("▶", centerX - w / 2 - 28, y);
      ctx.fillText("◀", centerX + w / 2 + 28, y);
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = PALETTE.textSecondary;
      ctx.fillText(item.label, centerX, y);
      ctx.restore();
    }
  });
}

export function drawTitleScreen(ctx: CanvasRenderingContext2D, selected: number): void {
  drawFieldDecor(ctx);

  setFont(ctx, 108, "800");
  ctx.textAlign = "center";
  ctx.save();
  ctx.letterSpacing = "18px";
  glowText(ctx, "SHATTER", FIELD_W / 2, 285, PALETTE.ship, 30);
  ctx.restore();

  setFont(ctx, 20, "500");
  ctx.save();
  ctx.letterSpacing = "6px";
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.textAlign = "center";
  ctx.fillText("GRAVITY WELL SHOOTER", FIELD_W / 2, 378);
  ctx.restore();

  drawMenu(ctx, [{ label: "PLAY" }, { label: "HOW TO PLAY" }], selected, FIELD_W / 2, 476, 52);

  setFont(ctx, 15, "500");
  ctx.save();
  ctx.fillStyle = PALETTE.textFaint;
  ctx.textAlign = "center";
  ctx.letterSpacing = "2px";
  ctx.fillText("▲ ▼  MOVE          ENTER  SELECT", FIELD_W / 2, 682);
  ctx.restore();
}

const HOW_TO_LINES = [
  "ROTATE            LEFT / RIGHT  or  A / D",
  "THRUST            UP  or  W",
  "FIRE               SPACE",
  "TORPEDO (SINGLE)   F  —  10s recharge, homes in a forward cone",
  "PAUSE              ESC  or  P",
  "",
  "The star at the center pulls every bullet and every rock —",
  "not your ship. Bend shots around it, or dive in for a risky line.",
  "",
  "Shoot a rock to split it: LARGE → MEDIUM → SMALL → gone.",
  "Armored rocks take several hits; a torpedo cracks any rock in one.",
  "Clear every rock to advance to a denser, faster wave.",
];

export function drawHowToPlayScreen(ctx: CanvasRenderingContext2D): void {
  drawFieldDecor(ctx, 0.12);

  setFont(ctx, 44, "800");
  ctx.textAlign = "center";
  glowText(ctx, "HOW TO PLAY", FIELD_W / 2, 110, PALETTE.ship, 16);

  setFont(ctx, 18, "500");
  ctx.textAlign = "left";
  ctx.fillStyle = PALETTE.textPrimary;
  const startY = 190;
  const lineH = 34;
  HOW_TO_LINES.forEach((line, i) => {
    ctx.fillStyle = line.startsWith(" ") || line === "" ? PALETTE.textSecondary : PALETTE.textPrimary;
    ctx.fillText(line, FIELD_W / 2 - 340, startY + i * lineH);
  });

  setFont(ctx, 16, "500");
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.textFaint;
  ctx.fillText("ESC  BACK", FIELD_W / 2, 668);
}

export function drawPausedOverlay(ctx: CanvasRenderingContext2D, selected: number): void {
  ctx.save();
  ctx.fillStyle = "rgba(6, 9, 16, 0.72)";
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  ctx.restore();

  const panelW = 480;
  const panelH = 320;
  const px = FIELD_W / 2 - panelW / 2;
  const py = FIELD_H / 2 - panelH / 2;
  ctx.save();
  ctx.fillStyle = "rgba(15, 20, 32, 0.92)";
  ctx.strokeStyle = PALETTE.textFaint;
  ctx.lineWidth = 1;
  roundRect(ctx, px, py, panelW, panelH, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  setFont(ctx, 36, "800");
  ctx.textAlign = "center";
  glowText(ctx, "PAUSED", FIELD_W / 2, py + 70, PALETTE.ship, 14);

  drawMenu(
    ctx,
    [{ label: "RESUME" }, { label: "RESTART" }, { label: "QUIT TO MENU" }],
    selected,
    FIELD_W / 2,
    py + 150,
    50,
  );
}

export function drawGameOverScreen(
  ctx: CanvasRenderingContext2D,
  score: number,
  wave: number,
  selected: number,
): void {
  drawFieldDecor(ctx);

  const panelW = 580;
  const panelH = 430;
  const px = FIELD_W / 2 - panelW / 2;
  const py = FIELD_H / 2 - panelH / 2;
  ctx.save();
  ctx.fillStyle = "rgba(15, 20, 32, 0.92)";
  ctx.strokeStyle = PALETTE.textFaint;
  ctx.lineWidth = 1;
  roundRect(ctx, px, py, panelW, panelH, 18);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  setFont(ctx, 18, "500");
  ctx.textAlign = "center";
  ctx.save();
  ctx.letterSpacing = "6px";
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.fillText("SHATTER", FIELD_W / 2, py + 65);
  ctx.restore();

  setFont(ctx, 52, "800");
  glowText(ctx, "GAME OVER", FIELD_W / 2, py + 130, PALETTE.ship, 18);

  setFont(ctx, 32, "600");
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.fillText(`SCORE ${score}`, FIELD_W / 2, py + 190);

  setFont(ctx, 18, "500");
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.fillText(`WAVE ${wave}`, FIELD_W / 2, py + 222);

  drawMenu(ctx, [{ label: "PLAY AGAIN" }, { label: "MENU" }], selected, FIELD_W / 2, py + 300, 52);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
