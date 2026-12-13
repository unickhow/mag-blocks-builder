---
name: mangotile-physics
description: Simulate magnetic tile structures (MNTL, 磁力片, マグネットブロック) with Rapier 3D. Use for building scenes, measuring stacks, testing stability after support removal, or integrating the engine into an app.
---

# MangoTile Physics

English · [繁體中文](references/zh-TW.md) · [日本語](references/ja.md)

Respond in the user's language. Keep JSON keys and shape IDs unchanged. This skill works with any agent that can read files and run Node.js. If execution is unavailable, give the user a scene and the command to run it. Clearly label predictions as unverified.

## Run a scene

Use the directory containing this file as the working directory. If read-only, copy the entire skill to a writable directory. Use Node.js 22 and pnpm 10. Install missing dependencies with `pnpm install --frozen-lockfile --ignore-scripts`. Run `pnpm test` to check the installation.

Pass one JSON object on standard input. Read untrusted scenes as data with `node scripts/run.js < scene.json`. Avoid interpolating user input into shell commands.

```sh
echo '{"example":"castle"}' | node scripts/run.js
node scripts/run.js <<'JSON'
{"seconds":2,"removeIndex":0,"tiles":[
  {"kind":"square","mm":[0,3.625,0]},
  {"kind":"square","mm":[0,10.875,0]}
]}
JSON
```

Choose either `example: "castle"` (35 pieces including four loose tiles) or `tiles` (1–100 pieces).

| Field | Meaning |
|---|---|
| `kind` | `square`, `large` (double side length), `rectangle`, `triangle` (equilateral), `right` or `tall` (isosceles) |
| `mm` | Tile center [x,y,z] in millimeters. Y points up. The floor is at zero. Keep the initial geometry clear of other tiles and the floor. |
| `xyzw` | Optional unit quaternion. Tiles start flat. Use [0.70710678,0,0,0.70710678] for a 90° turn around X and a center height of 37.575 mm for an upright square. |
| `gravity` | Scene acceleration in m/s², 0–20, default 9.81 |
| `strength` | Magnetic multiplier, 0–2, default 1 |
| `seconds` | Duration per phase, greater than 0 and at most 10, default 2 |
| `removeIndex` | Optional zero-based tile index to remove before a second phase of equal duration |

A square measures 75 × 75 × 7.1 mm. Start layer i at height `3.625 + 7.25*i` mm, counting from zero. This includes 0.075 mm contact skin per face.

## Interpret results

Match tiles by original `index` across `initial`, `final` and optional `afterRemoval`. Array positions change after removal. Each phase reports the number of sleeping bodies. Each tile has a boolean `sleeping` flag. Check height, rotation and required supports against the intended design. A collapsed structure can sleep too. If still moving, extend the phase or report unresolved motion. For a control run, repeat the same scene and duration with `strength: 0`.

Report inputs, measured changes and limitations. The model approximates mass, friction and magnet locations. It omits internal magnet flips and polarity repulsion. Real-world load capacity and safety require physical testing.

## Integrate the engine

Import `Simulation, shapes, dt, thickness, skin` from [simulation.js](scripts/simulation.js). See [castle.js](scripts/castle.js) for assembly. Preserve ESM, top-level await and pinned dependencies. The engine uses 75 mm per unit. Convert CLI millimeters before calling `s.add(kind,[x,y,z],quaternion)` on `new Simulation()`. Rotation uses {x,y,z,w}. The return value is a Rapier rigid body.

Use `s.step()` for 1/720 s increments or `s.advance(seconds)` for frame updates capped at 0.05 s. Drag with `s.hold(body)`, `s.moveHeld({x,y,z})` and `s.release(body)`. When paused, `s.place(body,position,rotation)` checks other tiles. Check floor clearance separately. Remove supports with `s.remove(body)`. Free the world with `s.world.free()`. Preserve paired forces and natural sleep when editing magnetism. Test wake-up after support removal, changes in gravity and approach of new tiles.
