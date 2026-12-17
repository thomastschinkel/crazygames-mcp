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
7. You preview the game in the portal and check the [requirements](https://docs.crazygames.com/requirements/intro/).
8. `cg_add_qa_result`, then `cg_submit_for_approval`.

## Ship an update

> Build the game and upload it as a new version of "neon-drift" with the note "New level 12, fixes Safari audio". Then submit it.

`cg_update_submission { submissionId, buildPath }` → `cg_add_qa_result { updateNoteText }` → `cg_submit_for_approval` (and `cg_release` if you have release rights and it is approved).

Tip: add this to your project's `CLAUDE.md` / `AGENTS.md` so every agent knows the routine:

```markdown
## Releasing to CrazyGames
Use the crazygames MCP tools. Game: neon-drift (submission id 1a2b…).
Build with `npm run build:web` (output ./dist), then cg_update_submission with buildPath ./dist,
cg_add_qa_result with a one-line changelog, cg_submit_for_approval.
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
