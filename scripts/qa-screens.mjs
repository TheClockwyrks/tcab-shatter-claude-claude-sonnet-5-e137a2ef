import { chromium } from "playwright";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { serveDir } from "./static-server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const distDir = path.join(root, "dist");
const outDir = path.join(root, ".qa");
fs.mkdirSync(outDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await serveDir(distDir, 4177);
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("console", (m) => { if (m.type() === "error") console.log("console error:", m.text()); });
page.on("pageerror", (e) => console.log("pageerror:", e.message));

await page.goto("http://localhost:4177/", { waitUntil: "load" });
await sleep(300);

// How to play
await page.keyboard.press("ArrowDown");
await sleep(100);
await page.keyboard.press("Enter");
await sleep(200);
await page.screenshot({ path: path.join(outDir, "how-to-play.png") });

// Back to title, reselect PLAY, then start and pause.
await page.keyboard.press("Escape");
await sleep(150);
await page.keyboard.press("ArrowUp");
await sleep(100);
await page.keyboard.press("Enter");
await sleep(200);
await page.keyboard.press("Escape");
await sleep(150);
await page.screenshot({ path: path.join(outDir, "paused.png") });

await browser.close();
console.log("done");
process.exit(0);
