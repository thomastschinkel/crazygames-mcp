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
7. `cg_qa_preview`: the agent gives you the QA preview link. You play the game there and tell the agent it works.
   Then `cg_add_qa_result`: the agent fills the QA checklist (automatic checks from the build, manual checks from the code and what you saw) and the update notes.
8. `cg_submit_for_approval`.

## Ship an update

> Build the game and upload it as a new version of "neon-drift" with the note "New level 12, fixes Safari audio". Then submit it.

`cg_update_submission { submissionId, buildPath }` → `cg_qa_preview` (you play the preview and say it works) → `cg_add_qa_result` (the agent fills the checklist and the update note; for a live game this submits the update for review) → `cg_release` if you have release rights and it is approved.

Tip: add this to your project's `CLAUDE.md` / `AGENTS.md` so every agent knows the routine:

```markdown
## Releasing to CrazyGames
Use the crazygames MCP tools. Game: neon-drift (submission id 1a2b…).
Build with `npm run build:web` (output ./dist), then cg_update_submission with buildPath ./dist.
Then give me the cg_qa_preview link. After I say it works, fill the QA checklist and update notes with cg_add_qa_result.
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

Every new build goes through CrazyGames' QA step before review. With this MCP, you only play; the agent does the paperwork.

1. **You play the preview.** `cg_qa_preview` returns `https://www.crazygames.com/preview/<submissionId>?gameBuildId=<build>&qaTool=true&role=developer`. It runs the build inside the real CrazyGames page. Play until gameplay starts and try what the game uses (ads, saving, invites, mute; mobile if it is mobile friendly). Then tell the agent it works, or what is wrong. You can close the QA page that opens after **Continue**.
2. **The agent fills the checklist.** `cg_add_qa_result { buildPath, dryRun: true }` lists the checks that apply to this game. Automatic checks come from the build: its file size, and the CrazyGames SDK calls found in the code (for Unity builds the agent passes them). The agent answers the manual checks from the code and from what you reported, writes the update notes and ad scenario, and saves with `previewApproved: true`. The tool refuses to save without it.
3. **Review.** On a live game, saving the QA result submits the update for review, exactly like **Continue** on the portal's QA page. A new game goes to review with `cg_submit_for_approval`.

Why not the portal's QA page? It starts empty: it cannot be pre-filled, so every check and the notes would have to be clicked and typed by hand. The difference from the portal: the preview also measures load time and memory at runtime. The agent records the static measurements instead, and CrazyGames runs its own QA during review.
