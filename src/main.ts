import { FIELD_H, FIELD_W, FIXED_DT, PALETTE } from "./constants";
import { Game } from "./game";
import { clearFrameEdges, initInput } from "./input";
import { initAudioOnInteraction } from "./audio";

const canvas = document.getElementById("stage") as HTMLCanvasElement;
const ctx2d = canvas.getContext("2d");
if (!ctx2d) throw new Error("2D canvas context unavailable");
const ctx: CanvasRenderingContext2D = ctx2d;

let scale = 1;
let offsetX = 0;
let offsetY = 0;

function resize(): void {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  scale = Math.min(w / FIELD_W, h / FIELD_H);
  offsetX = (w - FIELD_W * scale) / 2;
  offsetY = (h - FIELD_H * scale) / 2;

  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
}

window.addEventListener("resize", resize);
resize();

initInput();
initAudioOnInteraction();

const game = new Game();

// Debug hook for automated / QA driving; harmless at runtime for players.
(window as unknown as { __shatter: { game: Game } }).__shatter = { game };

let accumulator = 0;
let lastTime = performance.now();
const MAX_FRAME = 0.25; // clamp huge gaps (tab switch) to avoid spiral of death

function frame(now: number): void {
  let delta = (now - lastTime) / 1000;
  lastTime = now;
  if (delta > MAX_FRAME) delta = MAX_FRAME;
  accumulator += delta;

  while (accumulator >= FIXED_DT) {
    game.update(FIXED_DT);
    clearFrameEdges();
    accumulator -= FIXED_DT;
  }

  const dpr = window.devicePixelRatio || 1;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = PALETTE.background;
  ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.rect(0, 0, FIELD_W, FIELD_H);
  ctx.clip();

  game.render(ctx);

  ctx.restore();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
