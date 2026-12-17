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
7. `cg_qa_preview`: the agent gives you the QA preview link. You play the game there; the preview measures SDK usage, download size, load time and memory, and after **Continue** the portal shows the QA checklist with those checks filled in. You answer the rest (see the [requirements](https://docs.crazygames.com/requirements/intro/)) and submit.
8. `cg_submit_for_approval`.

## Ship an update

> Build the game and upload it as a new version of "neon-drift" with the note "New level 12, fixes Safari audio". Then submit it.

`cg_update_submission { submissionId, buildPath }` → `cg_qa_preview` (you play the preview and fill the QA checklist with your update notes in the portal) → `cg_submit_for_approval` (and `cg_release` if you have release rights and it is approved).

Tip: add this to your project's `CLAUDE.md` / `AGENTS.md` so every agent knows the routine:

```markdown
## Releasing to CrazyGames
Use the crazygames MCP tools. Game: neon-drift (submission id 1a2b…).
Build with `npm run build:web` (output ./dist), then cg_update_submission with buildPath ./dist.
Then give me the cg_qa_preview link so I can run the QA preview, and after that cg_submit_for_approval.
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

## How the QA preview works

Every new build goes through CrazyGames' QA step before review:

1. **Preview.** `cg_qa_preview` returns `https://www.crazygames.com/preview/<submissionId>?gameBuildId=<build>&qaTool=true&role=developer`. It runs your build inside the real CrazyGames page with a QA tool attached that records which SDK functions the game calls (ads, gameplay start/stop, data module, invite, leaderboard…), the initial download size, load time, peak memory and files that failed to load.
2. **Checklist.** Clicking **Continue** in the preview opens the portal's QA page (`/qa-continue/<submissionId>`). Checks the tool could measure are filled in automatically; the rest (for example "lands the player in gameplay", "ads placed correctly") you answer yourself. You add update notes (5 to 2000 characters) and confirm that the answers are correct.
3. **Submit.** The portal stores the result on the build (`cg_get_game` shows it as `qaResult`), and the submission can go to review with `cg_submit_for_approval`.

An agent can prepare everything up to the preview link and handle the submission after it, but the preview itself is meant to be played by you. `cg_add_qa_result` can record a checklist directly. Use it only with results you actually verified, because CrazyGames rejects submissions whose checks turn out to be wrong.
