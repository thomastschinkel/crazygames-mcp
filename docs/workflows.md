# Workflows and example prompts

Your agent can call `cg_guide` at any time for a short version of this page.

## Publish a new game

> Publish ./build to CrazyGames as "Neon Drift". It's a Unity 6 game, works on mobile in landscape, saves progress with the CrazyGames SDK, and uses midgame and rewarded ads. Covers are in ./marketing. Pick a fitting category and tags, write the description and controls from the README, and stop before submitting so I can preview it.

What the agent does:

1. `cg_get_profile`: checks you are allowed to submit (`submissionEligibility.canSubmit`).
2. `cg_list_categories_and_tags`: picks `categoryId` and `tagIds`.
3. `cg_create_submission` with `buildPath`: uploads the build and creates the draft.
4. `cg_update_submission`: category, tags, description, controls.
5. `cg_update_art`: the three covers (+ videos).
6. `cg_update_legal_form`: revenue-share answers (the agent should ask you about exclusivity).
7. `cg_qa_preview`: the agent gives you the QA preview link and stops. You play the game there, fill in the QA page and submit it, then tell the agent you are done.
8. `cg_submit_for_approval` (only once the build has your QA result).

## Ship an update

> Build the game and upload it as a new version of "neon-drift" with the note "New level 12, fixes Safari audio". Then submit it.

`cg_update_submission { submissionId, buildPath }` → the agent stops and gives you the QA preview link → you play it, fill in the QA page with the update notes and submit (for a live game this sends the update to review) → you tell the agent → `cg_qa_preview` confirms the QA result → `cg_release` if you have release rights and it is approved.

Tip: add this to your project's `CLAUDE.md` / `AGENTS.md` so every agent knows the routine:

```markdown
## Releasing to CrazyGames
Use the crazygames MCP tools. Game: neon-drift (submission id 1a2b…).
Build with `npm run build:web` (output ./dist), then cg_update_submission with buildPath ./dist.
Then stop and give me the QA preview link. I do the QA page myself; continue when I say I'm done.
```

## Check how a game is doing

> How did neon-drift do in the last 7 days compared to the benchmarks? Anything unusual day by day?

`cg_game_stats { slug, period: LAST_7_DAYS }` (includes top 20% / average / top 80% benchmarks) and `cg_daily_game_stats`.

> Is my game going to make it out of Basic Launch?

`cg_basic_launch_stats { slug }`.

## Money

> What did I earn in November, per game? Is my payout setup complete?

`cg_revenue { year: 2026, month: 11 }`, `cg_payouts`.

## Player feedback triage

> Summarize this week's bug reports for neon-drift by type and OS, find the three most common problems, and archive the reports we already fixed.

`cg_feedback_insights` → `cg_list_feedback { filter: { feedbackType: BUGS_CRASHES, dateFrom } }` → `cg_update_feedback { action: archive, feedbackIds }`.

## Cover A/B test

> Make a variant of the landscape cover with a brighter background (./art/cover-v2.png) and A/B test it against the current one.

`cg_create_artwork_experiment { type: COVERS, covers: { "16x9": "./art/cover-v2.png" }, start: true }`. A week later: `cg_get_artwork_experiment` for CTR and conversion per arm, then `cg_artwork_experiment_action { action: pick_winner, winner }`.

## Leaderboard moderation

> Someone has an impossible score on the neon-drift leaderboard. Remove it and turn on automatic deletion of flagged scores.

`cg_moderate_leaderboard_score { action: delete }`, `cg_update_leaderboard_flagging`.

## How QA works

Every new build goes through CrazyGames' QA step before review. **You do the QA step; the agent never does.** Only the QA preview sees what the build really does at runtime (which SDK calls fire: ads, saves, leaderboard scores, invites), so a checklist filled in by an agent would claim things nobody measured.

1. **The agent stops.** After a new build (`cg_update_submission` with `buildPath`, or `cg_create_submission`) the result contains `qaPreviewUrl` and the instruction to stop. The agent gives you the link and ends its turn.
2. **You do QA in the portal.** The link opens `https://www.crazygames.com/preview/<submissionId>?gameBuildId=<build>&qaTool=true&role=developer`, the build inside the real CrazyGames page with the QA tool. Play until gameplay starts and trigger what the game uses (midgame and rewarded ads, saving and reloading, leaderboard score, invites, mute; mobile if it is mobile friendly). Press **Continue**, answer the checklist, enter the update notes (and ad scenario) and submit. The agent can prepare for this with `cg_qa_checklist` (the checks for this game, the SDK calls found in the build, draft notes for you to paste).
3. **The agent continues.** Tell it you are done. `cg_qa_preview` then shows `hasQaResult: true` with what the QA tool detected and your notes. On a live game the update is in review; a new game goes to review with `cg_submit_for_approval`, which refuses while there is no QA result.

No tool writes a QA result, and `cg_graphql` refuses QA mutations.