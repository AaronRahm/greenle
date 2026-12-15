# Greenle

**[Play Greenle](https://aaronrahm.github.io/greenle/)** · [Source on GitHub](https://github.com/AaronRahm/greenle) · [Prompt record](PROMPT-RECORD.txt) · [Nine revisions](SUBMISSION.md#revision-cycle-ledger)

Greenle is a 3D putting game for desktop browsers. Each day, everyone on the same local calendar date plays the same Pinehaven green. The dashed line shows where you aim. Gravity bends the ball downhill, and the direction of the grass affects how soon it stops. The challenge is finding a line and a pace that work together.

The game runs in the browser with no sign-in. A daily hole in one unlocks **Free Play**, with 27 holes across three animated courses.

## Try your first putt

1. Choose **How to play** for a short guide, or **I know how** to begin. Check the target and distance at the top right. Click **Target** for a reading hint and your remaining strokes.
2. In **Keys** mode, drag across the green to inspect the slope. Try viewing it from the side or behind the cup. Scroll to zoom and press **H** to return behind the ball.
3. Tap **←** or **→** to aim a little uphill. Hold the key for a continuous turn. Hold **↓** to build power, then release to strike. Press **Esc** while drawing back to cancel.
4. Follow the ball to its new lie. Putt again to finish within the target, or press **R** for a fresh attempt. You can retry as often as you like.

For a mouse or trackpad, choose **Pointer**. Move to aim, press near the ball, pull back and release. You can also click a line on the green, set the power slider and choose **Putt**. Press **I** to inspect with the pointer, then press it again to return to putting. Both schemes lock the selected line during the backswing and use the same physics.

**Reading tip** — Press **C** to see equal-height contours at 8 cm intervals. Lines close together indicate a steeper slope. Press **G** to see which way the grass leans. A putt with the grain rolls farther than one against it. A fast ball can cross the cup and keep going.

## Daily Greenle

A new green arrives at local midnight. Short banks give you two strokes, longer crossings three and compound ridges four. The date determines the landform, starting lie, pin and grain. A new attempt keeps the same layout and your best finish for the day.

### Weekly card and sharing

Choose **Weekly card** or press **W** to see the Monday–Sunday card, including earlier weeks with saved results.

| Flag | How to earn it |
| --- | --- |
| Green | Finish on the stroke target |
| Blue | Beat the target in two or more strokes |
| Gold | Sink the first stroke of an attempt |

A better finish upgrades the flag. Each date counts once toward days won, aces and your streak. Streaks continue across weeks. If you won yesterday, you have until local midnight to extend the streak. A missed day ends the current streak and preserves your longest one.

**Preview text** shows the daily result. **Share result** copies it for you to paste. The seven squares correspond to Monday through Sunday. White means no flag yet, and X indicates a finished attempt without a win that day. The message includes the game link on the public site and the repository link in local previews. If the browser blocks automatic copying, you can select the text manually.

## Free Play

An ace on any daily attempt opens Free Play. Choose **Show me around** for an introduction or **Launch Free Play** to ride the rocket to the globe. **Esc** skips the flight. Turning off scenery animation skips it automatically.

Drag the planet, click the spin buttons or use **←** and **→**. Choose a course pin or card, then **Play** or **Resume**. During play, press **E** or click the globe to switch courses or return to Daily Greenle.

| Course | Setting | What to read |
| --- | --- | --- |
| Pinehaven | A forest at sunset with a lookout tower and drifting leaves | Rolling shoulders, ridges and double breaks |
| Coral Current | A reef with swimming fish and coral arches | Curving channels and banks |
| Aurora Reach | Arctic peaks, cabins and northern lights | Raised terraces, steep climbs and quick descents |

Each course has nine distinct greens, with a total par of 21. Free Play has no stroke limit. After the ball drops and the confetti clears, choose **Next hole** or press **N**. **R** resets the current hole while preserving earlier scores. The ninth result shows the full scorecard and offers a new round.

**Personal bests** are the lowest total strokes for all nine holes of each course. The trophy line on each globe card shows that course’s record, or a dash until you complete a round. An unfinished round, a higher total or a restart leaves the record intact. Greenle also recognizes a completed scorecard saved by the previous version.

## Saved progress

Daily results, the Free Play unlock, course progress, personal bests and preferences use local browser storage. Open the same address in the same browser profile to resume. A moving ball continues its roll, a finished hole reopens its result, and an unfinished backswing is canceled. The game remembers Keys or Pointer, sound, contours, grass grain and scenery animation. The device’s reduced-motion preference supplies the initial animation setting.

The public site and a local preview have separate saves. Clearing site data removes the saves for that address. If the browser blocks storage, you can still play in the open tab.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| **← / →** | Aim in Keys mode, orbit in Inspect, or spin the globe |
| **↓** | Hold for power and release to putt in Keys mode |
| **H** | Restore the camera behind your line at normal zoom |
| **I** | Toggle Inspect in Pointer mode |
| **C / G** | Toggle contours or grass grain |
| **R** | Reset the current hole |
| **W** | Open or close the weekly card on the daily green |
| **N** | Advance after a Free Play hole or start a new round after the ninth |
| **E** | Explore courses or return from the globe |
| **V / M / ?** | Open View, toggle sound or open the field guide |
| **Esc** | Cancel the backswing, exit inspection, close a panel, skip the flight or leave the globe |

## Run locally

Install Node.js if needed. In the project folder run

```sh
node server.mjs
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/) in a desktop browser with WebGL. Keep the terminal open while playing and press **Ctrl+C** to stop the server. The game uses JavaScript modules loaded over HTTP. No package installation or build step is required.

For static hosting, serve `index.html`, the JavaScript, CSS and SVG files at the project root, and `vendor/`. All assets load relative to the page. The included copy of [Three.js](vendor/three.module.js) uses the [MIT license](vendor/THREE-LICENSE.txt).

## How it works

- **Terrain and ball motion.** The surface mesh, contours and physics share one height function. Each physics step lasts 1/240 second. Local gradients, rolling resistance, speed-dependent drag and grass grain change the direction and speed of the ball. The fringe slows long putts and a raised perimeter keeps misses recoverable. Small visual hops fade as the ball slows.
- **Cup capture.** Each step checks the whole distance the ball traveled against the cup. A central approach can drop at a higher speed than a glancing one. Once captured, the ball drops below the lip, a sound plays and confetti rises before the result appears.
- **Worlds and camera.** Three.js renders the terrain, procedural scenery, rocket flight and rotating globe. The renderer is reused when switching holes. Inspection changes the camera while preserving the line. Wind, fish, snow and confetti are decorative.
- **Tuning.** Start with [tuning.js](tuning.js). `TUNING` holds slope, friction, power, aim sensitivity and camera settings. `EXPERIENCE` controls celebrations and travel. `COURSES`, `courseHole()` and `dailyHole()` define the layouts.

| Files | Responsibilities |
| --- | --- |
| `index.html`, `style.css`, `daily.css`, `scorecard.css` | Game interface, menus, loading screen and weekly card |
| `game.js`, `guide.js` | Input, game phases, camera, dialogs and tutorials |
| `physics.js`, `actors.js` | Ball simulation, green overlays, cup, flag and putter |
| `cup-animation.js`, `celebration.js` | Cup drop and confetti |
| `daily.js`, `scorecard.js` | Calendar, targets, streaks, stamps and sharing |
| `round.js`, `progress.js`, `preferences.js` | Scoring, course records, saved rounds and player settings |
| `scenery.js`, `environments.js`, `pinehaven.js`, `reef.js`, `fish-school.js`, `arctic.js` | Green construction and animated environments |
| `flight.js`, `planet.js` | Rocket sequence, globe, course markers and travel |

## Tests

Run `npm test` or use Node directly.

```sh
node tests/physics.mjs
node tests/cup.mjs
node tests/courses.mjs
node tests/progress.mjs
node tests/daily.mjs
node tests/scorecard.mjs
node tests/preferences.mjs
```

The seven suites cover ball motion, cup capture, all 27 Free Play layouts, 365 daily greens, interrupted shots, scorecards, personal records, calendar boundaries, sharing and settings. [Verification notes](VERIFICATION.md) distinguish browser testing from automated checks.

## Project history

The [first Git-tracked version](https://github.com/AaronRahm/greenle/commit/4c46bd0eab884ba053cb8ce9a3a3fbfcee4d5643) included the earlier local work. The [revision ledger](SUBMISSION.md#revision-cycle-ledger) links each of the nine subsequent gameplay revisions to its prompt and commit. Setup and documentation commits are separate.

The [complete prompt record](PROMPT-RECORD.txt) includes the [initial build request](prompts/001-initial.txt), earlier local prompts, planning and setup messages, and all nine revisions. To regenerate the record from the originals in `prompts/`, run `node scripts/export-prompts.mjs`.
