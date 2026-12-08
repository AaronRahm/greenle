# Project working notes

Preserve every user change prompt verbatim in the next numbered file under prompts/ before making its changes. The original prompt is prompts/001-initial.txt.

Do not commit or push the first build until the user explicitly requests it. Before the first commit, the user wants physical trackpad playtesting with contours off. Browser automation does not satisfy that hands-on check.

The December 8 change request expands the scope to Greenle Course Play: nine holes per course with forest, underwater, and arctic environments and a planet selector. Keep gameplay tuning and course definitions in tuning.js; daily Greenle is future work. Run node tests/physics.mjs after physics changes, and verify affected input flows in the browser after controls changes.

## Submission workflow

The user has now authorized the first commit and push, confirmed the physical trackpad playtest with contours off, and chosen a new public GitHub repository named greenle. Preserve that confirmation; do not ask for it again. Label the baseline accurately as the first Git-tracked version of Greenle Course Play, including earlier local work.

The baseline was pushed and verified on December 8, 2026: 4c46bd0eab884ba053cb8ce9a3a3fbfcee4d5643 in https://github.com/AaronRahm/greenle. The follow-up setup-verification documentation is not a revision cycle. GitHub CLI is available at ~/.local/bin/gh; Git authentication is configured for this repository.

Follow SUBMISSION.md. After the verified baseline push, wait for each user change prompt, save it verbatim in the next numbered prompt file before editing, make the real requested change, test it, commit and push, and report the count. Count only verified post-baseline prompt/change/commit/push cycles. Earlier local changes do not count without professor confirmation. The professor's original instructions, supplied in prompts/014-professor-assignment.txt, require at least nine cycles after the initial push. Use nine as the target; these supplied instructions supersede the earlier provisional ten-cycle plan. Setup and assignment-clarification commits do not count as revision cycles. Do not manufacture prompts or commits to reach the count. Regenerate PROMPT-RECORD.txt with node scripts/export-prompts.mjs after adding prompts.

After the final revision, finish and push README documentation, deploy and verify a publicly accessible game, and prepare the submission links, complete prompt record and an email draft. Do not send the email without a separate explicit instruction.
