# Greenle submission record

## Current state

- **Greenle** starts with a daily Pinehaven green. A hole in one unlocks Free Play across three nine-hole courses.
- Baseline: **committed, pushed and verified on December 8, 2026** as [4c46bd0](https://github.com/AaronRahm/greenle/commit/4c46bd0eab884ba053cb8ce9a3a3fbfcee4d5643), **First Git-tracked version of Greenle Course Play**. It already includes the earlier local revisions; it is not the original one-green prototype.
- Completed post-baseline revision cycles: **9 of 9**.
- Required cycles: at least **9** after the baseline push, according to step 8 of the professor's original instructions, supplied verbatim in `prompts/014-professor-assignment.txt`. The supplied assignment replaces the earlier provisional ten-cycle plan; it contains no separate in-class requirement.
- Earlier local work has **no credit toward this count** unless the professor confirms it qualifies. No earlier commits, push dates, or approvals have been reconstructed.
- Physical trackpad playtest with contours off: **confirmed by the user on December 8, 2026**, in `prompts/011-setup-confirmations.txt`.
- Git installation: **verified working**, version 2.39.5 (Apple Git-154), with tools at `/Library/Developer/CommandLineTools`. Local `main` tracks `origin/main`.
- GitHub: signed in as **AaronRahm**. Created the requested public repository at **https://github.com/AaronRahm/greenle** and connected it as `origin`.
- [Play Greenle on GitHub Pages](https://aaronrahm.github.io/greenle/). Public access verified on December 14, 2026.

## First push checklist

1. Physical trackpad playtest with contours off: **user confirmed; complete**.
2. Git installation and local repository initialization on `main`: **complete**.
3. GitHub account, repository ownership and public visibility: **verified**, AaronRahm/greenle; authenticated access reports ADMIN and an unauthenticated repository request succeeds.
4. Baseline file review: **complete**, 41 files covering source, tests, licensed dependency, documentation and prompts. Local credentials, tool installations and generated logs are excluded.
5. Repository-local commit identity: **configured**, using AaronRahm and its GitHub-provided noreply address.
6. Baseline commit and push: **verified complete**. Local HEAD, remote `main`, and GitHub's unauthenticated branch reference all matched the full baseline hash below. Its README was fetched without credentials and matched the local file byte-for-byte.
7. Track each verified project change in the ledger below.

Baseline contents: the game HTML/CSS/JavaScript and central tuning file; local server and package metadata; Three.js and its license; all three existing test suites; README, verification and working instructions; prompt sources and the exported prompt record; this submission ledger and `.gitignore`. No GitHub CLI binaries, account credentials or personal system files are included.

Baseline commit: `4c46bd0eab884ba053cb8ce9a3a3fbfcee4d5643`. Repository URL: https://github.com/AaronRahm/greenle. Public metadata, branch reference and committed README were verified without authentication. The follow-up commit recording this evidence is setup documentation, **not revision cycle 1**.

## Revision cycle ledger

Count a cycle only after a user prompt produces a real project change, its relevant checks pass, a commit is created, and that commit is verified on the remote. A prompt file, a local edit, or a commit without a successful push is not a completed cycle. Keep the original numbered prompt files intact. Operational messages and final documentation/deployment work are separate unless the professor explicitly accepts them as cycles.

| Cycle | Exact user prompt | Actual change | Verification | Commit | Verified pushed |
| --- | --- | --- | --- | --- | --- |
| 1 | [Globe design](prompts/015-globe-design.txt) | Added irregular islands, snowy ridges, clustered trees, shallow coastal water, drifting cloud banks and a starry sky. Fitted the planet above the menu controls. | Checked 1280 × 720 and 732 × 825 layouts, drag and spin controls, all three pins, and entry into Coral Current. No browser errors or warnings. | [a18487f](https://github.com/AaronRahm/greenle/commit/a18487f71dc682793fd8d7b8fc4b6920de6648a6) | Yes, remote main matched on December 14, 2026. |
| 2 | [Save course progress](prompts/016-save-course-progress.txt) | Each course saves its scorecard, current hole, strokes and ball in the browser. The last course reopens automatically. The globe shows progress for each round. | All four Node suites passed. Browser checks covered refreshing during a putt, reopening a finished hole, switching courses after closing the tab, resetting a hole, and saving a Pointer putt. | [e986e7f](https://github.com/AaronRahm/greenle/commit/e986e7f6ae1570fa714646662dba21d911f9d3bb) | Yes, remote main matched on December 14, 2026. |
| 3 | [Coral Current and Aurora Reach scenery](prompts/017-reef-and-arctic-scenery.txt) | Added coral arches, swaying kelp, manta rays, underwater light, northern lights, snow-covered firs and lit alpine cabins. Warmer flags and foreground fading keep the green visible. | All four Node suites passed. Checked geometry and unchanged green heights across all 18 updated holes. Browser checks covered putting, reset, orbit, maximum zoom, motion on and off, and returning to Pinehaven. No browser errors or warnings. | [11f28de](https://github.com/AaronRahm/greenle/commit/11f28de2dcda6705301a19bf06de1f85e0835e5d) | Yes, remote main matched on December 14, 2026. |
| 4 | [Pinehaven forest scenery](prompts/018-pinehaven-scenery.txt) | Added a timber lookout, layered sunset ridges, windblown pines, golden aspens, birds, split-rail fences and a wildflower meadow. Foreground trees fade during wide camera inspections. | All four Node suites passed. Checked scenery geometry and unchanged green heights on all 27 holes. Browser checks covered 732 × 825 and 1280 × 720 views, orbit, maximum zoom, animation pause and resume, putting, reset and switching all three courses. No browser errors or warnings. | [8dac9ed](https://github.com/AaronRahm/greenle/commit/8dac9ed5ad8678a76c0af3963006a4e65d8c1145) | Yes, remote main matched on December 14, 2026. |
| 5 | [Unique holes for every course](prompts/019-unique-course-holes.txt) | Kept Pinehaven’s original nine and designed 18 new greens with winding channels at Coral Current and terraces at Aurora Reach. Preserved earlier scorecards and added hole names, par and reading hints to the scorecard. | All four Node suites passed, including checks for 27 distinct, playable surfaces and older saves. In the browser, holed all three openers, advanced to each second hole, checked contours, reset, refreshed and switched courses with separate scores intact. | [f20bcc6](https://github.com/AaronRahm/greenle/commit/f20bcc64f9505896e220241344591f27f15bebd0) | Yes, remote main matched on December 14, 2026. |
| 6 | [Daily Greenle and Free Play](prompts/020-daily-greenle-and-free-play.txt) | Added a date-based Pinehaven challenge, difficulty-based targets, an illustrated loading screen and optional guides. A daily ace unlocks a rocket flight to the Free Play globe. Daily and course progress save separately. | All five Node suites passed. A longer simulation found playable aces on 3,653 dates. Browser checks covered a missed target, a two-stroke win that kept Free Play locked, an ace, the flight and skip option, all three course entries, reloads and the return to Daily. | [0d2a7b7](https://github.com/AaronRahm/greenle/commit/0d2a7b74a21c92448d8c07417d7b00a22cfa4639) | Yes, remote main matched on December 14, 2026. |
| 7 | [Weekly scorecard and sharing](prompts/021-weekly-scorecard-and-sharing.txt) | Added Monday–Sunday flag stamps, current and best daily streaks, win and ace totals, past scorecards and a shareable result with a seven-square summary. | All six Node suites passed. In the browser, upgraded a two-stroke win to gold, confirmed a replay and reload kept one win and one ace, and pasted the exact five-line share result. A two-week sample verified past cards and manual copying when clipboard access was blocked. | [24b5a2f](https://github.com/AaronRahm/greenle/commit/24b5a2fc6ed1ccd1395ca30cbd33a2119816d804) | Yes, remote main matched on December 14, 2026. |
| 8 | [Remember player settings](prompts/022-remember-player-settings.txt) | Saved the control scheme, sound, contours, grass grain and scenery animation independently of scores. | All seven Node suites passed. In a separate browser preview, changed all five via the menu and shortcuts, closed and reopened the tab, checked the restored controls and overlays, then reversed the choices and refreshed. | [788abca](https://github.com/AaronRahm/greenle/commit/788abcade765eee2a674e021527dfe5cea3ec79e) | Yes, remote main matched on December 14, 2026. |
| 9 | [Free Play personal bests](prompts/023-free-play-personal-bests.txt) | Each globe card shows the lowest stroke total from a complete nine-hole round on that course. Earlier finished scorecards are imported. | All seven Node suites passed. In an isolated preview with eight Pinehaven scores, the ninth putt recorded 17 strokes. The record remained after starting a new round and reloading. Coral Current kept 27 and an unplayed Aurora Reach showed a dash. | [f89eef8](https://github.com/AaronRahm/greenle/commit/f89eef8383519dfe708be0c43395b287ab73e0d2) | Yes, remote main matched on December 14, 2026. |

The initial baseline, setup records and ledger-only updates are excluded from this count. Update this ledger after each verified push and wait for the user's next change prompt between cycles.

## Prompt archive

`prompts/001-initial.txt` through `prompts/008-direct-keyboard-camera.txt` preserve the initial build and earlier saved prompts. `prompts/009-submission-and-git-workflow.txt` preserves the submission request; subsequent prompts continue the existing numbering.

`prompts/014-professor-assignment.txt` preserves the professor's original 12-step assignment as supplied by the user. Step 8 calls for at least nine prompted changes, each committed and pushed. The final descriptive Markdown file, shareable hosting and submission email follow those revisions. Looking through additional code documentation is optional.

`prompts/earlier-session-messages.json` preserves operational, planning and continuation messages in their original order. They do not count toward the revisions. `scripts/export-prompts.mjs` combines them with the numbered originals in [PROMPT-RECORD.txt](PROMPT-RECORD.txt). The archive through revision nine contains 23 numbered files and nine earlier messages. Regenerate it after saving a new prompt.

```sh
node scripts/export-prompts.mjs
```

## Submission links and release checks

- [Play Greenle](https://aaronrahm.github.io/greenle/) in a desktop browser.
- [Open the public repository](https://github.com/AaronRahm/greenle) and [read the finished project description](README.md).
- [View the verbatim prompt record](PROMPT-RECORD.txt) or [open the plain text version](https://aaronrahm.github.io/greenle/PROMPT-RECORD.txt).

The [final documentation commit](https://github.com/AaronRahm/greenle/commit/bd8fc1437732c24d19a48480a9eec3c4efb9bc53) followed all nine gameplay revisions. Each of the nine hashes above was verified in the history of the remote main branch, with its corresponding prompt and code change.

All seven Node suites passed. GitHub Pages served the homepage, every runtime file and the prompt record byte for byte as tested. A fresh browser tab displayed the 3D Pinehaven green and opened the tutorial without sign-in. The public repository, README and prompt record also opened without credentials.

## Setup verification — December 8, 2026

Reviewed AGENTS.md, README, all eight earlier numbered prompts, the static entry point, tuning, server, dependency license and test layout. No `.git` directory was found in the workspace or the checked parent directories. System Git and `xcode-select` could not find Apple's developer tools; GitHub CLI and Homebrew were also unavailable.

All three existing suites passed when invoked directly with Node: physics, cup/drop capture, and all 27 course/hole combinations with scoring. Syntax checks passed for `game.js` and `server.mjs`. `npm` is unavailable in this session; no dependency installation is needed to run the direct Node commands. A focused scan of project text found no matching credential/private-key patterns. This was a source/file review, not a comprehensive security audit. The existing game behavior was not changed for setup.

Prepared official GitHub CLI 2.106.1 outside the project and verified its archive's SHA-256 against GitHub's release metadata. After successful browser authorization, installed it at `~/.local/bin/gh` so future pushes do not depend on temporary files. The tool and credentials are not part of the baseline. The prompt exporter passed its syntax check; the first export was checked byte-for-byte against all 11 source prompts then present, alongside four earlier operational messages. Later messages continue the numbering and are included when the archive is regenerated.

After the user finished Apple's installation, verified `git --version` reports 2.39.5 (Apple Git-154) and `xcode-select -p` resolves to `/Library/Developer/CommandLineTools`. Initialized the previously untracked workspace on `main`. GitHub authorization completed successfully; the signed-in API identity is AaronRahm. Configured the repository-local commit identity with that username and its GitHub ID-based noreply address, plus the GitHub CLI credential helper. No personal email address is included in commit metadata.
