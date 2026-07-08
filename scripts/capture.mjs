import { chromium } from "playwright";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { serveDir } from "./static-server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const distDir = path.join(root, "dist");
const proofDir = path.join(root, "proof");
const videoTmpDir = path.join(root, ".tmp-video");
fs.mkdirSync(proofDir, { recursive: true });
fs.mkdirSync(videoTmpDir, { recursive: true });

const PORT = 4173;
await serveDir(distDir, PORT);
const URL = `http://localhost:${PORT}/`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const consoleErrors = [];
function attachErrorLogging(page, label) {
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(`[${label}] console: ${msg.text()}`);
  });
  page.on("pageerror", (err) => consoleErrors.push(`[${label}] pageerror: ${err.message}`));
}

async function getState(page) {
  return page.evaluate(() => {
    const w = window.__shatter.game.world;
    return {
      state: window.__shatter.game.state,
      ship: {
        pos: w.ship.pos,
        facing: w.ship.facing,
        alive: w.ship.alive,
        invulnerableUntil: w.ship.invulnerableUntil,
        vel: w.ship.vel,
      },
      rocks: w.rocks.map((r) => ({ id: r.id, pos: r.pos, size: r.size, health: r.health })),
      saucer: w.saucer ? { pos: w.saucer.pos } : null,
      torpedo: w.torpedo
        ? { pos: w.torpedo.pos, heading: w.torpedo.heading, targetLock: w.torpedo.targetLock }
        : null,
      score: w.score,
      lives: w.lives,
      wave: w.wave,
      simTime: w.simTime,
      bullets: w.bullets.length,
    };
  });
}

async function tap(page, code, ms = 40) {
  await page.keyboard.down(code);
  await sleep(ms);
  await page.keyboard.up(code);
}

let botTargetId = null;

async function aimAndFireOnce(page) {
  const s = await getState(page);
  if (!s.ship.alive || s.rocks.length === 0) return s;

  let target = s.rocks.find((r) => r.id === botTargetId);
  if (!target) {
    let nearest = null;
    let nd = Infinity;
    for (const r of s.rocks) {
      const dx = r.pos.x - s.ship.pos.x;
      const dy = r.pos.y - s.ship.pos.y;
      const d = Math.hypot(dx, dy);
      if (d < nd) {
        nd = d;
        nearest = r;
      }
    }
    target = nearest;
    botTargetId = nearest ? nearest.id : null;
  }

  const dx = target.pos.x - s.ship.pos.x;
  const dy = target.pos.y - s.ship.pos.y;
  const dist = Math.hypot(dx, dy);
  const desired = (Math.atan2(dy, dx) * 180) / Math.PI;
  let diff = desired - s.ship.facing;
  diff = ((diff + 540) % 360) - 180;
  if (diff > 10) await tap(page, "ArrowRight", 22);
  else if (diff < -10) await tap(page, "ArrowLeft", 22);
  else {
    await tap(page, "Space", 12);
    if (dist > 220) await tap(page, "ArrowUp", 30);
  }
  return s;
}

const browser = await chromium.launch({ args: ["--no-sandbox"] });

// ---------------------------------------------------------------------------
// Phase 1: load, title screen, console-error check.
// ---------------------------------------------------------------------------
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
attachErrorLogging(page, "main");
await page.goto(URL, { waitUntil: "load" });
await sleep(500);
await page.screenshot({ path: path.join(proofDir, "title.png") });
console.log("captured proof/title.png");

// ---------------------------------------------------------------------------
// Phase 2: start playing, exercise inertial flight, thrust, rotation, wrap,
// primary fire, and rock splitting via real (bot-driven) input.
// ---------------------------------------------------------------------------
await page.keyboard.press("Enter");
await sleep(250);

await tap(page, "ArrowUp", 500);
await tap(page, "ArrowLeft", 300);
await tap(page, "ArrowUp", 400);
await tap(page, "ArrowRight", 500);

for (let i = 0; i < 260; i++) {
  await aimAndFireOnce(page);
}

let s = await getState(page);
console.log("after shoot phase:", JSON.stringify({ score: s.score, rocks: s.rocks.length, wave: s.wave }));

for (let attempt = 0; attempt < 10; attempt++) {
  await tap(page, "Space", 15);
  await sleep(40);
  const check = await getState(page);
  if (check.bullets > 0) break;
  await sleep(150);
}
await page.screenshot({ path: path.join(proofDir, "gameplay.png") });
console.log("captured proof/gameplay.png");

// ---------------------------------------------------------------------------
// Phase 3: warhead.png — a damaged armored rock + a torpedo homing in flight
// + the torpedo HUD indicator, all in one live frame.
// ---------------------------------------------------------------------------
await page.evaluate(() => {
  const w = window.__shatter.game.world;
  w.ship.pos = { x: 300, y: 500 };
  w.ship.vel = { x: 0, y: 0 };
  w.ship.facing = -60;
  w.ship.invulnerableUntil = w.simTime + 6;
  w.torpedoReady = true;
  w.torpedoRechargeStart = null;
  w.torpedo = null;

  // A visibly damaged large rock elsewhere on the field.
  let dmg = w.rocks.find((r) => r.size === "large");
  if (!dmg && w.rocks.length) dmg = w.rocks[0];
  if (dmg) {
    dmg.pos = { x: 950, y: 180 };
    dmg.vel = { x: 0, y: 0 };
    dmg.health = Math.max(1, dmg.maxHealth - 1);
  }

  // A target rock ahead of the ship, ~12deg off its facing, within the
  // torpedo's forward homing cone, far enough to still be mid-flight shortly
  // after launch.
  const heading = (w.ship.facing + 12) * (Math.PI / 180);
  const dist = 340;
  const targetPos = {
    x: w.ship.pos.x + Math.cos(heading) * dist,
    y: w.ship.pos.y + Math.sin(heading) * dist,
  };
  let target = w.rocks.find((r) => r !== dmg && r.size === "large");
  if (!target) target = w.rocks.find((r) => r !== dmg);
  if (target) {
    target.pos = targetPos;
    target.vel = { x: 0, y: 0 };
    target.health = target.maxHealth;
  }
});
await sleep(60);
await tap(page, "KeyF", 15);
await sleep(260);
await page.screenshot({ path: path.join(proofDir, "warhead.png") });
console.log("captured proof/warhead.png");
await sleep(400);

// ---------------------------------------------------------------------------
// Phase 4: verify wave-clear transition (fast-forward by emptying the field).
// ---------------------------------------------------------------------------
{
  const before = await getState(page);
  await page.evaluate(() => {
    window.__shatter.game.world.rocks = [];
  });
  await sleep(200);
  const duringBanner = await getState(page);
  await sleep(1700);
  const after = await getState(page);
  console.log(
    "wave-clear check:",
    JSON.stringify({
      beforeWave: before.wave,
      bannerWave: duringBanner.wave,
      afterWave: after.wave,
      afterRocks: after.rocks.length,
    }),
  );
}

// ---------------------------------------------------------------------------
// Phase 5: lose all lives to reach game-over, then capture it.
// ---------------------------------------------------------------------------
for (let i = 0; i < 3; i++) {
  await page.evaluate(() => {
    const w = window.__shatter.game.world;
    if (!w.ship.alive) return;
    w.ship.invulnerableUntil = w.simTime - 1;
    if (w.rocks.length === 0) {
      w.rocks.push({
        id: -1000 - Math.random(),
        pos: { ...w.ship.pos },
        vel: { x: 0, y: 0 },
        size: "large",
        radius: 46,
        health: 3,
        maxHealth: 3,
        spin: 0,
        angle: 0,
        shape: [1, 1, 1, 1, 1, 1, 1, 1],
        hitFlashUntil: 0,
      });
    } else {
      w.rocks[0].pos = { ...w.ship.pos };
      w.rocks[0].vel = { x: 0, y: 0 };
    }
  });
  await sleep(1500);
  const st = await getState(page);
  console.log(`after death ${i + 1}:`, JSON.stringify({ lives: st.lives, state: st.state }));
  if (st.state === "game-over") break;
}

let tries = 0;
while (tries < 20) {
  const st = await getState(page);
  if (st.state === "game-over") break;
  await sleep(200);
  tries++;
}
await sleep(200);
await page.screenshot({ path: path.join(proofDir, "game-over.png") });
console.log("captured proof/game-over.png");

// ---------------------------------------------------------------------------
// Phase 6: gravity.webm — a bullet visibly bending as it passes the star.
// ---------------------------------------------------------------------------
{
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: videoTmpDir, size: { width: 1280, height: 720 } },
  });
  const gpage = await ctx.newPage();
  attachErrorLogging(gpage, "gravity");
  await gpage.goto(URL, { waitUntil: "load" });
  await sleep(300);
  await gpage.keyboard.press("Enter");
  await sleep(200);
  await gpage.evaluate(() => {
    const w = window.__shatter.game.world;
    w.ship.pos = { x: 130, y: 300 };
    w.ship.vel = { x: 0, y: 0 };
    w.ship.facing = 0;
    w.ship.invulnerableUntil = w.simTime + 8;
  });
  const video = gpage.video();
  const start = Date.now();
  while (Date.now() - start < 4500) {
    await gpage.evaluate(() => {
      const w = window.__shatter.game.world;
      w.ship.pos = { x: 130, y: 300 };
      w.ship.vel = { x: 0, y: 0 };
      w.ship.facing = 0;
    });
    await tap(gpage, "Space", 15);
    await sleep(280);
  }
  await sleep(500);
  await ctx.close();
  const videoPath = await video.path();
  fs.copyFileSync(videoPath, path.join(proofDir, "gravity.webm"));
  console.log("captured proof/gravity.webm");
}

// ---------------------------------------------------------------------------
// Phase 7: torpedo.webm — launch straight, home in the forward cone, detonate
// with a harder outward scatter than a bullet shatter.
// ---------------------------------------------------------------------------
{
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: videoTmpDir, size: { width: 1280, height: 720 } },
  });
  const tpage = await ctx.newPage();
  attachErrorLogging(tpage, "torpedo");
  await tpage.goto(URL, { waitUntil: "load" });
  await sleep(300);
  await tpage.keyboard.press("Enter");
  await sleep(200);
  await tpage.evaluate(() => {
    const w = window.__shatter.game.world;
    // Stage the shot in a corner, far from the star's strong-pull zone, so
    // the post-impact scatter reads clearly instead of getting swallowed by
    // gravity near the core.
    w.ship.pos = { x: 120, y: 120 };
    w.ship.vel = { x: 0, y: 0 };
    w.ship.facing = 20;
    w.ship.invulnerableUntil = w.simTime + 8;
    w.torpedoReady = true;
    w.torpedoRechargeStart = null;
    w.torpedo = null;

    const heading = (w.ship.facing + 13) * (Math.PI / 180);
    const dist = 260;
    const targetPos = {
      x: w.ship.pos.x + Math.cos(heading) * dist,
      y: w.ship.pos.y + Math.sin(heading) * dist,
    };
    let target = w.rocks.find((r) => r.size === "large");
    if (!target) target = w.rocks[0];
    if (target) {
      target.pos = targetPos;
      target.vel = { x: 0, y: 0 };
      target.health = target.maxHealth;
    }
    // Keep the field otherwise sparse near the shot line for a clean clip.
    w.rocks = w.rocks.filter((r) => r === target || Math.hypot(r.pos.x - 640, r.pos.y - 360) > 40);
  });
  await sleep(150);
  const video = tpage.video();
  await tap(tpage, "KeyF", 15);
  await sleep(3600);
  await ctx.close();
  const videoPath = await video.path();
  fs.copyFileSync(videoPath, path.join(proofDir, "torpedo.webm"));
  console.log("captured proof/torpedo.webm");
}

await browser.close();
fs.rmSync(videoTmpDir, { recursive: true, force: true });

if (consoleErrors.length) {
  console.error("CONSOLE/PAGE ERRORS DETECTED:");
  for (const e of consoleErrors) console.error(" -", e);
  process.exitCode = 1;
} else {
  console.log("No console or page errors detected.");
}

process.exit(process.exitCode ?? 0);
