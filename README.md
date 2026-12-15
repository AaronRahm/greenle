# Greenle

A quiet, browser-based putting game about reading the slope and judging the pace. Start with one daily Pinehaven green. A hole in one opens Free Play across **Pinehaven** (golden-hour forest), **Coral Current** (underwater reef), and **Aurora Reach** (arctic).

## Run locally

From this folder, run:

```sh
node server.mjs
```

Open **http://127.0.0.1:4173/** in a desktop browser. Keep the terminal running. Ctrl+C stops the server. No installation or build step is needed. Three.js and its MIT license are included locally. A static host needs `index.html`, the root CSS, SVG and JavaScript files, and `vendor/`. Use HTTP to load the modules.

## Daily Greenle

New players can choose **How to play** or **I know how**. Everyone on the same local calendar date gets the same green. The date seeds the terrain, grass direction, ball position and pin in `dailyHole()` in `tuning.js`. A new green arrives at local midnight.

Short banks give you two strokes, longer crossings three and compound ridges four. Click **Target** for the reading hint, strokes left and best score. Keep putting from each new lie until you sink the ball or run out of strokes. **R** starts another attempt on the same green. Retries are unlimited and keep your best finish for that date.

Sink your first stroke on any daily attempt to unlock **Free Play** in this browser. Choose **Show me around** for the tour or **Launch Free Play** to ride the rocket to the globe. Escape skips the flight. Turning off scenery animation or using reduced motion skips it automatically. Existing course scorecards are preserved and become accessible after the daily ace.

### Weekly scorecard and sharing

Select **Weekly card** or press **W** on the daily green to open your Monday–Sunday card. Finish on target for a green flag, under target for blue, or in one stroke for gold. Retries can upgrade a flag. Each date counts once, even if you ace it several times. Use the arrows to revisit past weeks.

The card tracks your current streak, longest streak, days won and aces. A streak continues across weeks. If you won yesterday, you have until local midnight to extend it. Missing a whole day breaks the streak. Scores stay in this browser for this game address. Greenle imports the dated best score still available from the previous version.

Choose **Preview text** to see the result or **Share result** to copy it. The message includes the challenge number, green, best score, any active streak, and seven colored squares in weekday order. A white square means no flag yet. An X marks a finished attempt without a win that day. The link points to the game when playing on a public HTTPS site and to the GitHub project in local previews. Paste the text wherever you want to share it.

## Free Play

Each course has nine distinct greens. Pinehaven starts with a gentle side slope and builds to rolling ridges and hollows. Coral Current winds through channels and across banks. Aurora Reach tests pace on raised shelves and steep descents. Open the scorecard to revisit the current hole's name, par and reading hint. A missed putt can be played again from where it stops.

A successful ball rolls into the cup, then a small burst of confetti rises from the opening. The result waits another 1.2 seconds before appearing. Choose **Next hole** or press **N**. The ninth result shows the complete scorecard and offers a new round. Par is 21.

Click the **globe** at the top right, or press **E**, to swoop out to the planet. Drag the planet, use its spin buttons, or use Left/Right. Course cards show the current hole and total strokes for each round in progress. Select a course pin or course card, then Play/Resume. **Return to your hole**, E, or Esc returns to the current course. **Play Daily Greenle** returns to Pinehaven’s separate daily challenge. Exploring pauses ball movement and celebrations.

**Progress saves automatically for each course.** Reopen the same game address in the same browser profile to resume your last course with its scorecard, current hole, strokes and ball position. A putt in motion resumes rolling. A finished hole reopens at the result so you can advance. Closing during a backswing cancels it. Saves stay in this browser and are lost if you clear the site's data. If the browser blocks saving, the scorecard lets you know and you can still switch courses while the tab stays open.

The hole counter at the top opens the scorecard. **R resets only the current hole**, clearing its strokes and restoring its original lie; earlier scores remain. After completing all nine holes, **Play a new round** resets that course.

## Controls

- **Keyboard:** Left/Right aim. Hold Down to draw back; **release Down to strike**. Escape cancels before release. Aim locks during the backswing. Drag anywhere on the green to orbit/tilt the camera, and use two-finger trackpad scrolling (or the mouse wheel) to zoom. No Inspect toggle is needed.
- **Mouse / Trackpad:** move to aim, then pull down from the ball or its ring and release. Alternatively, tap a line or choose Lock aim, adjust the power slider, and press Putt. Both options use the same shot and physics model as the keyboard.
- **Camera:** View opens orbit/tilt buttons and, in Keys mode, zoom buttons. Pointer mode keeps its separate **Inspect** toggle for camera dragging or arrow-key camera movement. Camera movement preserves the selected line; starting a Keys camera gesture cancels any pending backswing so releasing Down cannot accidentally strike. **H** returns behind the selected line and restores normal zoom. Switching back to Keys leaves Pointer's Inspect mode automatically.
- **Settings** — Greenle remembers your choice of Keys or Pointer, sound, contours, grass grain and scenery animation in this browser at the same game address. Changes save immediately and apply across Daily and Free Play. Scenery animation follows the device’s reduced-motion preference until you choose a setting in View.

| Key | Action |
| --- | --- |
| R | Reset the current hole, including during a roll or celebration |
| W | Open or close the weekly scorecard on the daily green |
| N | Next hole after the result; new round after hole 9 |
| E | Explore courses / return |
| I | Toggle inspection in Pointer mode |
| H | Camera behind the ball, with normal zoom |
| V | View and settings |
| C / G | Contours / grass-grain arrows |
| M / ? | Mute / field guide |
| Esc | Cancel backswing or locked pace; leave inspection; close panels; return from planet |

## Terrain and rolling

Terrain geometry and physics share one analytic height function. Course definitions use side slopes, elevation changes, Gaussian shoulders/hollows, saddles, and gradual waves. Contours trace equal elevations at 8 cm intervals. The aim indicator stays straight; it does not predict the ball's curved path.

Fixed 1/240-second physics applies local slope, rolling resistance, speed drag, static settling, and directional grass grain. The fringe slows overshoots, and the raised perimeter keeps the ball recoverable. Wind, fish, snow, and confetti are decorative. Cosmetic turf chatter is deterministic, limited to 3 mm, and fades at rest; it is not a full airborne ball simulation.

The grass texture, grain arrows, and resistance use the same direction. With the nap rolls farther; against it stops sooner. Cup capture sweeps the entire movement segment across the opening and checks speed and how centrally the ball passes. The ball need not stop on the hole. Firm passes can roll past. The existing 5% cup enlargement and 15% taller flag remain.

## Tuning and code

**`tuning.js` is the central tuning file.** `TUNING` contains friction, aim, power, cup, camera, and visual settings. `EXPERIENCE` sets celebration and globe timing. Each entry in `COURSES` links to its own nine holes. `courseHole()` places the selected layout in the world. Terrain heights, contour lines and rolling slopes all use the same landforms.

Camera drag and zoom feel use `cameraOrbitSensitivity`, `cameraTiltSensitivity`, and `cameraZoomSensitivity`; `cameraMinDistance` and `cameraMaxDistance` bound the zoom. Camera zoom is saved with each course session. H and Reset restore the default distance.

| Module | Responsibility |
| --- | --- |
| `game.js` | Inputs, game phases, course sessions, camera travel, UI |
| `round.js` | Nine-hole progression and scoring |
| `progress.js` | Local saves, scorecard and ball validation, and restoring the last course |
| `physics.js` | Active terrain, deterministic roll, grain, swept cup capture |
| `cup-animation.js` / `celebration.js` | Drop into the cup and confetti |
| `actors.js` | Ball, cup, flag, putter, aim, true contours, grain arrows |
| `scenery.js` / `environments.js` | Terrain, forest, reef, arctic, ambient animation |
| `planet.js` | Spinnable globe, clouds, atmosphere, course pins |
| `fish-school.js` | Shaped reef fish, fin membranes, skin details, and coordinated swimming |

Coral Current uses three detailed reef-fish varieties: shaped heads and tapering bodies, forked tails, curved fin membranes with rays, cheek-mounted eyes, mouth/gill lines, fine scales, and distinct skin patterns. A shared swimming wave bends each body and all attached details together; pectoral fins flutter separately. Schools follow continuous paths without wrapping across the screen. Fish count, size, cruise rate, and tail rate are in `tuning.js`. Scenery animation pauses both their travel and fin movement.

Scene resources are disposed when switching holes; the renderer is reused. Everything is original procedural geometry and local code. The forest takes palette/silhouette inspiration from Firewatch; no Firewatch assets are used. No accounts, services, network assets, or server-side state are required.

## Verification

```sh
node tests/physics.mjs
node tests/cup.mjs
node tests/courses.mjs
node tests/progress.mjs
node tests/daily.mjs
node tests/scorecard.mjs
node tests/preferences.mjs
```

Or `npm test`. These cover terrain gradients, stopping, grain, determinism, speed-sensitive capture/drop, recoverable misses, all 27 course/hole combinations, scoring, the nine-hole limit, saved rounds and recovery from interrupted shots or damaged saves. The daily suite checks 365 dates for distinct, aceable greens and verifies date changes, target limits, the unlock and separate saves. The scorecard suite checks streaks, flag upgrades, old saves, calendar boundaries and shared results. `VERIFICATION.md` records browser playthroughs and what still needs hands-on checking.

The browser checks are functional automation, separate from a physical trackpad playtest. The user confirmed physical trackpad playtesting with contours off on December 8, 2026, before the first commit.

## Prompt and submission record

The original prompt is in `prompts/001-initial.txt`; subsequent change prompts are preserved verbatim in numbered files. The Course Play request is `prompts/006-greenle-course-play.txt`; the detailed-fish revision is `prompts/007-detailed-coral-current-fish.txt`; direct camera controls for Keys mode are in `prompts/008-direct-keyboard-camera.txt`.

The project repository is [AaronRahm/greenle](https://github.com/AaronRahm/greenle). This baseline is the **first Git-tracked version of Greenle Course Play**, including the earlier local changes. See `SUBMISSION.md` for baseline verification, the revision-cycle count and remaining submission steps. Earlier local changes are preserved as history but do not count as post-push revision cycles without the professor's confirmation. The final public game deployment follows the required revisions.

The [baseline commit, 4c46bd0](https://github.com/AaronRahm/greenle/commit/4c46bd0eab884ba053cb8ce9a3a3fbfcee4d5643), was pushed and verified on December 8, 2026. The repository and committed README were checked without authentication. The baseline and setup-verification documentation are separate from the required user-prompted revision cycles.

`PROMPT-RECORD.txt` combines the verbatim numbered prompts and recovered earlier operational messages. Regenerate it with `node scripts/export-prompts.mjs` after saving each new prompt. The baseline records the existing Course Play build; it does not reconstruct commits for the original one-green prototype or subsequent local-only work.
