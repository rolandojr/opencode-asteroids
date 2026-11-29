# AGENTS.md

## Overview

Vanilla JS/HTML5 Canvas Asteroids clone. No frameworks, no bundler, no package.json, no build/lint/test tooling — don't look for npm scripts; they don't exist.

## Running / verifying

Open `index.html` directly in a browser, or `npx serve .` → http://localhost:3000. There are no automated tests; verify changes by playing the game.

## Architecture

- All game code lives in a single file `game.js` (~420 lines, ES6 classes, no modules). `index.html` only hosts the canvas and loads the script.
- Global state: `ship`, `bullets`, `asteroids`, `particles`, and `state` (`'playing' | 'dead' | 'gameover'`).
- Pattern: each entity class implements `update(dt)` / `draw()`; the main loop (`requestAnimationFrame`) calls `update(dt)` then `draw()` with dt in seconds, clamped to 0.05.
- The world is toroidal: entities wrap at edges via `wrap(v, max)`; collisions are plain circle distance (`dist`).
- Input: `keys` (held) and `justPressed` (consumed exactly once per frame via `pressed(code)`).

## Conventions & gotchas

- Comments, README, and in-game HUD strings are in Spanish — keep new comments and UI text in Spanish.
- Canvas is fixed 800×600: the `W`/`H` constants in `game.js` must match the `width`/`height` attributes on the `<canvas>` in `index.html`. Change both together.
- The README mentions power-ups and a "shooting star" asteroid type; these do NOT exist in the code. Trust `game.js` as the source of truth.
- Per-size tuning constants (radius, speed, points) live in the `RADII`/`SPEEDS`/`POINTS` arrays near the top of the Asteroid class section.
