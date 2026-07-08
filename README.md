# Shatter

**Shatter** is a neon, top-down space-rock shooter for the browser. Pilot a
small ship adrift in a single square of deep space, turning and thrusting
under pure momentum while jagged rocks drift and tumble around you. Firing
splits a large rock into smaller ones, and the smaller ones into smaller
ones still, until the last fragments wink out. Clear the field and a new,
denser wave arrives; an enemy saucer wanders in to hunt you.

Shatter's defining feature is the **gravity well**: a star fixed at the
center of the field pulls on everything that flies ballistically — every
bullet and every rock. Your ship and the enemy saucer are powered craft that
fly free of the pull, so the star never wrests the ship out of your hands;
instead it shapes the board. Shots bend as they cross the center, so you can
curve a bullet around the star to strike a rock on its far side, and rocks
travel on curved, wrapping paths that keep the whole field churning. The
core is solid — the ship slides along it rather than through it — and any
rock the star swallows reappears from the edge of the field, so the well
stirs the board without ever emptying it.

This build is the **Warhead** ruleset: rocks are armored (larger rocks take
several hits to break) and the ship carries a single, slow-recharging
**torpedo** — a guided munition that flies true through the gravity well,
homes onto a target in a narrow forward cone, and cracks any rock outright
while blasting its fragments outward harder than a bullet shatter does.

Everything is drawn in code with Canvas 2D — no art files, no fonts fetched
at runtime, no backend, no accounts. It's a static site that runs entirely
in the browser.

## Controls

Keyboard only.

| Action              | Keys                          |
| -------------------- | ------------------------------ |
| Rotate                | `Left` / `Right` or `A` / `D`  |
| Thrust                 | `Up` or `W`                    |
| Fire (primary)          | `Space`                       |
| Fire torpedo (secondary) | `F`                          |
| Pause                    | `Esc` or `P`                 |
| Menus / pause / game over | `Up`/`Down` (or `W`/`S`) to move selection, `Enter`/`Space` to confirm, `Esc` to go back |

The ship has no reverse and no brake — kill speed by turning around and
thrusting against your motion, or let the gentle drag bleed it off.

## Development

Requires only Node.js and npm.

```sh
npm install
npm run dev
```

This starts a local Vite dev server (with hot reload) and prints a URL to
open in your browser.

## Production build

```sh
npm ci
npm run build
```

This runs a type check and bundles the game into `dist/`, with `dist/index.html`
as the entry point. The `dist/` directory is a fully self-contained static
site — serve it as-is from the root of any static file server:

```sh
npx vite preview
```

(or any other static file server pointed at `dist/`).

## Project structure

```
src/
  constants.ts   physics/gameplay tuning values and the palette
  vec.ts         vector math, including torus (wrap) distance helpers
  entities.ts    type definitions for the ship, rocks, bullets, torpedo, saucer
  spawn.ts       rock creation, splitting, wave spawning, star-recycling
  physics.ts     the fixed-timestep simulation loop, gravity, and collisions
  particles.ts   small cosmetic explosion/impact particle system
  render.ts      in-game Canvas 2D rendering and the HUD
  screens.ts      title, how-to-play, paused, and game-over screens
  audio.ts        synthesized Web Audio sound effects (optional, muted-safe)
  input.ts        keyboard state and edge-detection helpers
  game.ts         the game's state machine (title/how-to-play/playing/paused/game-over)
  main.ts         canvas setup, letterbox scaling, and the render/physics loop
```

## Verification tooling

`scripts/capture.mjs` drives the built game with the project's own
Playwright/Chromium (headless, `--no-sandbox`) to check for console errors
and to capture the screenshots and clips in `proof/`. It is not part of the
playable build.
