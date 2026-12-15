# Greenle verification

## Final gameplay build — December 14, 2026

The [revision ledger](SUBMISSION.md#revision-cycle-ledger) links all nine changes and records the checks performed for each. The seven Node suites cover the 27 Free Play holes, 365 daily layouts, cup capture, scoring, saves, records, settings and streaks. The prompt export was checked against the 23 numbered originals and nine additional messages in chronological order.

Browser playthroughs covered the welcome guide, a daily miss, a two-stroke win, a hole in one, the rocket ride and access to all three courses. A repeated ace kept one day of streak credit. Copying and pasting the five-line result matched the preview. Preferences persisted across a closed and reopened tab.

The course-record check used an isolated local preview with sample scores on the first eight Pinehaven holes. The ninth putt finished in 17 total strokes. Starting a new round and refreshing kept the 17-stroke record, a separate 27-stroke Coral Current record and an empty Aurora Reach record. Automated checks also covered lower and higher totals, partial rounds and blocked storage.

The user confirmed physical trackpad playtesting with contours off before the original baseline. The later browser checks used automation. The remaining notes describe specific earlier builds and their limitations at the time.

## First Git-tracked baseline — December 8, 2026

The user confirmed physical trackpad playtesting with contours off before the first commit, approved a public `greenle` repository, completed Apple's Command Line Tools installation, and authorized GitHub CLI. Git 2.39.5 is working, and the GitHub account was verified as AaronRahm.

All three existing Node suites passed during baseline preparation: rolling/terrain physics, swept cup capture and drop, and all 27 course/hole combinations with scoring. Game and server syntax checks passed. The prompt exporter reproduced all 13 numbered prompt files byte-for-byte in the combined record, with four earlier operational messages also included. No gameplay behavior changed during setup; whitespace cleanup removed one existing blank-line space in a shader and an extra blank line in `.gitignore`.

Reviewed and committed 41 files as **First Git-tracked version of Greenle Course Play**, hash `4c46bd0eab884ba053cb8ce9a3a3fbfcee4d5643`. This captures the already-developed Course Play game and earlier local changes; no earlier commit history was reconstructed. Local credentials, installed tools and system files are excluded. The commit uses the account's GitHub noreply address.

Pushed `main` to https://github.com/AaronRahm/greenle and verified its remote branch hash matches the local baseline. An unauthenticated GitHub API request returned the same branch hash; an unauthenticated raw README download matched the local file byte-for-byte. Repository visibility is PUBLIC, and authenticated ownership reports ADMIN. The subsequent setup-verification documentation does not count as a project revision cycle. Completed post-baseline prompt/change/commit/push cycles: **0**. Final game deployment awaits the requested revisions.

---

# Direct camera controls in Keys mode — December 8, 2026

## Camera gestures

With Keys selected, dragging the canvas now orbits and tilts the camera directly, including when starting on the ball. Trackpad-style scrolling or the mouse wheel smoothly changes camera distance. Inspect is hidden and I does nothing in Keys mode; Pointer keeps its existing Inspect control and gestures. View includes zoom buttons for Keys. H restores the behind-the-ball view and normal zoom. Camera sensitivities and distance limits live in `tuning.js`.

At 943 × 825 CSS pixels, direct dragging and scrolling preserved the selected 0.12003-radian line exactly and kept the stroke count at zero. The View panel showed 135% after zooming in, and H restored 100%. Repeated scrolling reached the configured near/far limits (175% and 40% in the rounded display), with the corresponding zoom button disabled. Drag and scroll cannot change the aim or trigger a stroke.

Held Down while clicking the green to start a camera gesture: the pending backswing cancelled, and releasing Down left zero power and zero strokes. Pointer capture is cleared on release, cancellation, focus loss, reset and scheme changes. Switching from Pointer Inspect to Keys returned to aiming without requiring a second toggle.

## Putting and Pointer regression checks

- After Keys aim, drag, zoom and H, a Down-release putt at approximately 0.08758 radians and 53% power holed in one stroke.
- Pointer click-lock at approximately 0.08608 radians and 53% slider power retained its line and power through Inspect dragging and H. Putt was disabled during Inspect; leaving Inspect and pressing Putt holed in one stroke.
- Pointer's Inspect button remained visible and its Keys-only zoom controls stayed hidden. Scrolling in Pointer Inspect did not change the displayed zoom.
- Pointer pullback/release from the ball, after setting the line and switching schemes, also holed in one stroke at approximately 53% power.
- Reset restored the starting lie, zero strokes/power and normal camera distance. The final preview is fresh Pinehaven hole 1 with Keys selected, contours off and no strokes. The user's separate Coral Current round was preserved.
- Syntax checks passed for `game.js` and `tuning.js`. Browser console checks reported no errors or warnings. No physics code or physics tuning changed; the physics suites were not rerun for this input revision. Course-session zoom save/restore and pointer-cancellation paths were also reviewed in code.

These are browser input checks, not a physical trackpad ergonomics test. The exact prompt was saved before edits in `prompts/008-direct-keyboard-camera.txt`. Git status was attempted before editing and remains unavailable because Apple's command-line developer tools are missing. No commit or push was performed. The local server remains running at http://127.0.0.1:4173/.

---

# Coral Current fish detail — December 8, 2026

## Models and swimming

Replaced the oval sphere bodies and cone fins with three varieties of original, shaped reef fish. Bodies have rounded shoulders, tapered abdomens, narrow tail roots and defined faces. Curved, forked tails and dorsal, anal, pectoral and pelvic fin membranes include fine rays and translucent edges. Flush eyes have irises, pupils and small catchlights; mouth/gill seams, lateral lines, subtle scale patterns and distinct skin coloration add detail. The same deformation bends bodies, fins and markings together, avoiding detached eyes or rigid tails. Pectoral fins flutter at their tips.

Schools now follow continuous elliptical routes with distinct phases and loose three-dimensional spacing. Refined their size and paths after the first game-view check to keep nearby fish visible through the swim cycle. The central tuning file exposes count (36), size, cruise rate and tail rate. Nine instanced drawing batches share the geometry across the school.

## Verification

- Inspected all three varieties in a temporary close-up browser scene and in Coral Current's normal putting view at 1280 × 720. Checked the silhouettes, forked tails, connected fins, eyes, gills and skin patterns. The temporary inspection page was removed afterward.
- Viewed different swimming poses and exercised the scenery-animation pause/resume control. The pause covers both travel and body/fin movement.
- Completed Coral Current hole 1 with keyboard aiming and Down-release putting at approximately 53% power. Cup capture, confetti and the one-stroke result still worked. Reset restored the 5.5 m lie and zero strokes.
- Browser console checks reported no shader errors, warnings or other errors. Syntax checks passed for the new fish module, environment module and tuning file.
- A one-off Node geometry check confirmed finite positions, normals, UVs, fin weights and per-fish phases, finite instance transforms at multiple times, and repeatable poses at a paused time. No physics or input code changed, so the physics suites were not rerun for this visual revision.

The user's existing Coral Current round on hole 4 was preserved in its original browser tab. Verification used a separate preview, left on Coral Current hole 1 with animation on and contours off. The local server remains running at http://127.0.0.1:4173/.

The exact prompt is saved in `prompts/007-detailed-coral-current-fish.txt`. Git status was attempted before editing and remains unavailable because Apple's command-line developer tools are missing. No commit, push or deployment was performed.

---

# Greenle Course Play — December 8, 2026

## Nine-hole round and terrain

Completed all nine Pinehaven holes through normal browser controls at 943 × 825 CSS pixels. Each Next hole rebuilt the actual terrain and cup position, restored the new starting lie, reset the current stroke count, and retained earlier scores. The final scorecard showed all nine results and a 10-stroke total after the test replay of hole 4. Play a new round returned to hole 1 with nine empty scorecard cells. N also advanced from the result to hole 2.

Hole 3 missed and stopped 0.3 m from the cup; a second, gentle putt from that lie holed and recorded two strokes. R on hole 4 restored its 7.3 m initial lie and zero strokes while keeping the first three scores. Final preview is reset on Pinehaven hole 1, 5.5 m, zero strokes, Keyboard selected, scenery on, contours off.

`node tests/physics.mjs`, `node tests/cup.mjs`, and `node tests/courses.mjs` passed. The new suite checks every course/hole combination (27): a successful putt, exact repeatability, analytic gradients against finite differences, stopped/recoverable misses, and fresh lies. Round tests cover scoring without duplicate accumulation, refusing to advance an unfinished hole, the ninth-hole limit, independent new rounds, and invalid course/hole input. A straight starting putt still breaks downhill and misses. The suite finds a valid solution, rather than relying on hidden browser state or an autoplay feature. The reef/arctic holes use rotations of the nine shared authored landforms; they are not 27 unrelated layouts.

## Cup celebration and reset

Observed the ball drop followed by a burst of small, tumbling confetti pieces rising from the cup. The result remained hidden during the burst; one browser measurement waited 1,205 ms from entering the celebration phase to the result, consistent with the 1.2-second configured delay. Captured the visible mid-burst state and then the “You made it.” result. The stroke count stayed at one.

R during the celebration immediately restored the initial lie, zero power, zero strokes, and an empty current score. The old popup remained hidden while operating the camera and contour controls afterward. The delay is driven by the active game phase, so reset has no outstanding timeout to cancel. The existing speed-dependent swept capture and half-second drop tests still pass; 5% cup enlargement and 15% flag enlargement remain unchanged.

## Input and camera

- Keyboard-only Pinehaven hole 1: aim about 0.09598 radians, approximately 51% power, holed on Down release.
- Pointer aiming plus slider: selected about 0.08608 radians at 51% and 53% power and holed. Later holes used the same shared shot path with keyboard line adjustment and slider pace.
- Pullback/release: Aurora Reach hole 1, aim about −0.21232 radians, dragged 117 pixels for approximately 53% power and holed in one stroke.
- Inspection keys, higher camera, orbit, and H preserved the selected 0.29350-radian line and did not add a stroke. Visible camera buttons also preserved a zero-radian line after reset. True equal-height contour lines appeared on the terrain.
- R, E, Esc from the globe, and N after holing were exercised. An extra Down press during a resumed roll did not add a stroke. Keyboard and pointer still call the same strike function; exact angle/power equivalence and fixed-step determinism are checked in code/tests rather than by precision-matching physical input durations.

## Planet and environments

Opened the globe from active play and results; selected courses using a planet pin and the cards. Dragging the globe and the visible spin buttons rotated it. The camera journey zooms out over the current green, transitions to the small planet, and reverses when returning. Scenery-off mode used the shorter transition and successfully returned with Esc.

Started a reef putt and immediately opened the globe. Its displayed distance stayed at 5.5 m, its aim at 0.35000 radians, and its count at one stroke while dragging and spinning the planet. Switched back to Pinehaven and recovered the completed nine-hole, 10-stroke scorecard. Returning to Coral Current resumed the saved roll, which stopped 1.7 m away; it still counted one stroke. Progress is in memory for the current tab, not saved across reloads.

Inspected all three rendered settings: wind-blown forest foliage and leaves; reef fish with animated tails, kelp, bubbles, coral and moving light on the ground; snow, ice formations and animated aurora ribbons. Refined the globe's size/framing and tree distribution after the first visual check, and clarified fish silhouettes. Fixed a stale status message/intro when restoring a completed course. No browser console warnings or errors were reported in the final checks. Scene disposal and renderer reuse were reviewed in code; no GPU memory profiling was performed.

## Scope, submission, and remaining hands-on check

This build implements Course Play. Daily date-based Greenle, daily environment selection, streaks, and shareable results are future work. All assets remain original procedural/local geometry; no package install or external service is needed. The run command is `node server.mjs`; open http://127.0.0.1:4173/. The local server is running for the preview.

Physical trackpad ergonomics, subjective green readability, and sound quality still require the user's hands-on check; browser automation does not satisfy the pre-commit trackpad request. Automated checks establish functionality and deterministic physics, not a calibrated real-world grass or underwater-water simulation. Underwater is a visual theme with the same putting rules.

The exact change prompt was saved before edits as `prompts/006-greenle-course-play.txt`. Existing project files were inspected and backed up outside the project. Git status was attempted before editing, but Apple command-line developer tools are missing; there is no `.git` directory. No commit, push, repository initialization, deployment, or GitHub login was performed.

---

# Cup capture, drop, and flag revision — December 3, 2026

## Moving-ball capture

Reproduced a moderate-speed pass starting 0.3 m before the cup at 1.35 m/s. Before the change it came within 8.14 mm of the centre but did not hole out: the old 0.95 m/s cutoff rejected it. The same rolling case now captures above the old speed limit, without stopping over the cup.

The new rule sweeps the entire movement segment against the opening. Capture speed depends on the path through it: clean centre entries allow up to 1.8 m/s, while glancing lip entries require gentler pace. The opening remains the actual cup radius; there is no attraction zone outside it.

`node tests/cup.mjs` passed: moving centre pass, reasonable off-centre pass, slow lip entry, stationary off-centre ball already over the hole, whole-opening crossings between samples, no capture before reaching the cup, fast pass rejection, fast edge-graze rejection, and misses outside the lip. The reproduced failure is a dedicated regression case. Existing `node tests/physics.mjs` also passed, preserving friction, grain, recovery, repeatability and normal holeability.

## Drop animation

Both terrain layers now discard the circular opening, revealing a cup liner, inner wall, and bottom. A half-second presentation animation starts at the saved entry point, rolls inward and lowers the ball; it is not an instant hide or teleport. Capture is committed before animation, so stroke inputs cannot add another shot.

Pose tests verify a continuous entry, inward travel, monotonic descent, completion below the lip, hiding at the end, and fresh reset state. Browser verification explicitly waited for the `dropping` phase: the ball was visible at the cup, the status said “Dropping in,” and the win panel had not appeared. The subsequent hole-out panel showed exactly one stroke.

A second browser shot was reset with R during the drop. It immediately restored the 7.0 m lie, zero power and zero strokes. A later check confirmed the win panel remained hidden. No delayed timer can resurrect the old result.

## Cup and flag size

The shared rendered/collision radius is 0.105 × 1.05 = 0.11025 m, increasing diameter by exactly 5%. The flagpole is 1.4 × 1.15 = 1.61 m; flag cloth height and elevation also increase by 15%. Automated assertions verify the requested ratios. The updated geometry rendered in the browser with no console warnings or errors.

The preview is reset with Keyboard selected. The exact prompt is preserved in prompts/005-cup-capture-and-flag.txt. No commit, push, or deployment was performed. Git status was attempted before editing; Apple command-line developer tools are still unavailable.

---

# Rolling, grain, and compact UI revision — December 3, 2026

## Rolling physics and grass grain

- Baseline measured before editing: the straight 40% starting shot travelled 12.15 m and rolled for 9.74 s. With the new resistance it travels 4.07 m and settles in 3.64 s. A straight 60% shot settles in about 5.02 s. These are fixed-step simulation times, not browser wall-clock measurements.
- Rolling resistance increases from 0.37 to 0.65 m/s², with mild speed drag, a low-speed static settling check, and stronger fringe resistance. Grain scales resistance by direction; it cannot add energy.
- Matching-speed rolls from the same central lie travelled 3.16 m with the nap versus 2.17 m against it. Automated checks verify with-grain < cross-grain < against-grain resistance and higher fringe drag.
- Automated checks passed for a retuned uphill hole, exact repeatability, downhill break, fast cup passes and slow capture, rejection of extra strokes while rolling, recovery after misses, bounded full-power shots, and terrain gradient accuracy. The longest sampled full-power shot settled in 11.25 s.
- Turf chatter is deterministic and bounded to 3 mm. Tests verify it vanishes at low speed and at rest. It is presentation-only; there is no random lateral impulse or friction-free bouncing phase.

## Texture and compact UI

- Reviewed the updated green in the local browser at 943 × 825 CSS pixels. Grass now has consistent world-scale, directionally drawn blade texture and a subtle bump map. Its lean matches the physics and grain overlay.
- Added ball dimples/marking and rotation driven by rolling distance. Chatter and contact-shadow changes are intentionally very small; their exact height bound was verified through code/tests rather than screenshot measurement.
- Replaced the large fixed camera panel, large status caption, and oversized lower controls with a roughly 610 × 70 px idle control bar, compact top metadata, and closed-by-default View/help panels. Pointer mode reveals its extra power row only when selected.
- G displayed faint grain arrows on the turf. The top-right grain arrow changed orientation as the camera orbited; its label reflected the selected line versus the nap.

## Browser controls and normal play

- Keyboard-only uphill shot at approximately 0.152 radians and 61% power holed in one stroke on Down release.
- Pointer-selected line at 0.15644 radians and 61% slider power also holed in one stroke.
- A slightly under-hit keyboard shot stopped 0.4 m from the cup and returned to aiming without the previous long crawl.
- Escape during a held backswing cancelled without a release stroke. R during a held backswing likewise reset safely. R also worked when a settings checkbox had focus and after a hole-out.
- I entered inspection; Left and Down moved the camera, preserved the selected 0.152-radian line, and kept the stroke count at zero. H returned behind the ball; I resumed putting.
- V opened settings, C toggled contours, G toggled grain, M toggled sound, and ? opened the shortcut guide. Camera and pointer-control buttons remained available.
- An additional Down press during the roll did not add a stroke. Reset returned to 7.0 m, zero strokes/power, the initial camera, and closed panels.
- No browser console errors or warnings were reported. Syntax checks passed for game.js and scenery.js; `node tests/physics.mjs` passed.

## Remaining limits and saved work

Physical trackpad feel still requires hands-on user playtesting. This remains a deterministic gameplay approximation, not a full grass/rigid-body simulation. The phrase “UV” was interpreted as the UI; the turf UV mapping was also made world-consistent as part of the texture work.

The exact change prompt is saved in prompts/004-roll-grain-and-compact-ui.txt. No commit, push, or deployment was performed. Git status was attempted before editing and remains blocked by missing Apple command-line developer tools. The existing local server was reused and left running.

---

# Visual and control revision — December 3, 2026

## Slope readability and scenery

Reviewed the new scene in the local browser at 863 × 825 CSS pixels, from the starting view and an elevated, orbited view, with contours off. The high right shoulder, curved mowing bands, dark fringe, and long softened tree shadows now provide visible shape cues. The central cross-slope is 4%, with a smooth high-side shoulder outside the intended line. Rendering and physics share the same height function.

Added original procedural mountain ridges, layered conifers, amber broadleaf crowns, rough grass, rocks, warm sky and sunlight. Crown and grass motion use a wind field; moving tree shadows use matching deformation. Leaves drift and flutter, and the flag ripples. Reviewed different rendered frames during play and inspection. Wind animation can be paused, and browser reduced-motion preferences disable it initially. Reduced-motion initialization was checked in code; the in-browser animation toggle was exercised.

The first visual check revealed overly heavy shadows and crowded tree framing. Softened the shadow maps, increased ambient fill, opened the initial camera angle, reduced tree sizes, and replaced vertical ridge bands with triangular mountain faces. Fixed a geometry-conversion warning; no new rendering errors were reported in the final browser check.

## Keyboard controls

- Held Down and released: the ball immediately rolled and counted one stroke without pressing Up.
- Completed a keyboard-only, one-stroke hole using uphill aim and approximately 39% power.
- Pressed Escape during a held Down backswing, then released: returned to aiming with zero power and zero strokes.
- Pressed Up after cancellation: no stroke.
- Repeated Down and pressed Up while rolling: the count remained one stroke.
- Focus loss, inspection, scheme switching, and reset clear the held-key latch in code so their later key release cannot trigger a stroke. Escape and reset were exercised in-browser; the other cancellation guards were reviewed in code.

## Pointer, camera, and physics regression checks

- A pointer-selected line at 0.29232 radians and 39% slider power holed in one stroke.
- Inspection dragging and raising/returning the camera preserved that locked angle and power; inspection itself counted no strokes.
- A straight keyboard putt visibly broke left, missed, stopped, and returned to aiming at the new lie.
- Reset restored the original 7.0 m lie, zero strokes, zero power, and initial camera. Left the preview reset with Keyboard selected, contours off, and wind on.
- `node tests/physics.mjs` passed. Coverage includes a retuned uphill hole, deterministic results, downhill break, speed-sensitive capture, rejecting a second strike while rolling, recoverable full-power misses, and re-putting. Added finite-difference checks that the sculpted terrain's analytic gradients match its height function.
- Syntax checks passed for game.js and scenery.js. No external assets, services, or new packages are required.

## Remaining hands-on check

Physical trackpad comfort and subjective slope readability still need the user's playtest. The browser interactions verify functionality, not physical trackpad ergonomics. No commit, push, or deployment was performed. Git status was attempted before editing and still cannot run because this Mac's Apple command-line developer tools are missing.

The change prompt is preserved verbatim in prompts/003-visuals-and-release-stroke.txt; the earlier server-start prompt is in prompts/002-run-server.txt.

---

# First build verification — December 3, 2026

## Browser play flow

Tested in the in-app desktop browser at 662 × 772 CSS pixels with WebGL rendering and no reported console errors.

- Keyboard: held Down, released to hold about 40% power, pressed Up to strike immediately; uphill aim holed in one stroke. Escape cancelled a backswing to zero power and zero strokes.
- Mouse / Trackpad: tapped an uphill point to lock aim, set slider to 40%, and holed in one stroke. Dragged from the ball down 88 pixels and released: produced one 40% stroke.
- Camera: orbit buttons, return behind ball, and inspection dragging worked. A locked angle of 0.25760 radians and 40% power survived inspection; strokes remained zero until Putt. The resulting putt holed.
- Straight putts with contours off visibly broke left and missed low. Stopped misses returned to aiming at their new lie.
- Reset during and after play restored 7.0 m, zero strokes, zero power, and aiming. Contour toggle and control scheme switching worked.
- Fixed an observed tap aiming issue so pointerdown explicitly reads the clicked terrain point. Keyboard controls also continue working after clicking buttons.

## Automated physics checks

`node tests/physics.mjs` passed: downhill break, uphill hole, repeatable exact result, fast cup pass versus slow capture, rejection of a second strike while rolling, stopping within playable bounds for full-power shots in many directions, re-putting after a miss, and the initial lie.

Syntax checks passed for game.js and server.mjs. Both control schemes call the same strike and simulation functions; equal angle/power equivalence was checked through code, not precision input matching in the browser.

## Limits and follow-up

No physical trackpad was available to the agent. Browser pointer actions establish functional behavior, not trackpad comfort. Sound synthesis and mute wiring were reviewed in code; audio quality was not assessed by listening. The subtle slope is visible through tilted stripes and terrain, but its readability and the comfort of pullback versus slider deserve user playtesting before committing. All played test shots used contours off until the final overlay toggle check.

The workspace was empty before editing. Git status was attempted first, but /usr/bin/git failed because Apple command-line developer tools are missing. No repository initialization, commit, push, or GitHub authentication was performed.
