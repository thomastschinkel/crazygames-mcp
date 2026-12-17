export const GUIDE = `# CrazyGames Developer Portal: how it works and which tools to use

## Concepts
- A **submission** is your game in the portal (UUID id, plus a slug). Its numeric **game id** (submission.game.id) is used by feedback, leaderboard moderation and cg_get_game_business. Stats use the **slug**.
- gameStatus: SUBMISSION (in review / draft) -> BASIC_LAUNCH (limited test release, judged on metrics) -> FULL_LAUNCH. status is the review state (DRAFT, NEW_SUBMISSION, ... , REJECTED).
- Each upload of game files is a **build** (a version). A new build on a live game is reviewed and then released (updates are usually approved automatically).
- Covers: 16x9 (1920x1080), 2x3 (800x1200), 1x1 (800x800). Gameplay videos are optional, landscape and portrait.
- Requirements & SDK docs: https://docs.crazygames.com

## Publish a new game
1. cg_get_profile: check submissionEligibility.canSubmit and that legal is accepted.
2. cg_list_categories_and_tags: pick a categoryId and tagIds.
3. cg_create_submission { gameName, gameLoaderType, buildPath, fullscreen, mobile flags, progressSaveType, ... } -> submission id.
4. cg_update_submission { submissionId, changes: { categoryId, tagIds, description, controls } }.
5. cg_update_art { submissionId, covers: { "16x9": path, "2x3": path, "1x1": path } } (+ videos if you have them).
6. cg_update_legal_form { submissionId, isEligible, makeExclusive, hasImplementedSDK, suitableForChildren }.
7. QA is done by a PERSON in the portal, never by you. STOP: cg_qa_preview { submissionId } gives the link; hand it to the person and end your turn. They play the build in the QA preview (which records the SDK calls), fill in the QA page and submit it. cg_qa_checklist can help you tell them what to trigger and draft update notes / ad scenario for them to paste. Continue only after they say they are done and cg_qa_preview shows hasQaResult: true.
8. cg_submit_for_approval { submissionId }. It refuses while the build has no QA result; the error lists anything else still missing.
9. Follow progress with cg_get_game (status, generalFeedback, currentBuildFeedback, rejectionFeedback).

## Ship an update (new version) of a live game
1. Build the game locally.
2. cg_update_submission { submissionId, buildPath, changes: {} } uploads the files as a new build.
3. STOP for QA: the result of step 2 has qaPreviewUrl. Give it to the person and end your turn. They play the build in the QA preview, fill in the QA page (checklist, update notes) and submit it in the portal; on a live game that sends the update to review. No tool writes QA results.
4. When the person says they are done: cg_qa_preview must show hasQaResult: true. Then follow it with cg_get_game. When approved and you have release rights: cg_release.

## Change store page info / art
- Text, category, tags, platform flags, multiplayer, leaderboard: cg_update_submission with only the fields that change (dryRun: true shows the full input first).
- Covers/videos: cg_update_art. A/B test art: cg_create_artwork_experiment, then cg_get_artwork_experiment for results and cg_artwork_experiment_action pick_winner.

## Numbers
- Overview of all games: cg_games_overview_stats { period }.
- One game: cg_game_stats { slug, period } (with benchmarks), cg_daily_game_stats { slug, from, until } for charts.
- Basic Launch verdict data: cg_basic_launch_stats { slug }.
- Money: cg_revenue { year, month }, cg_get_game_business { gameId } (7d / 30d / all-time revenue), cg_payouts (Tipalti).

## Players
- Feedback: cg_list_feedback, cg_feedback_insights, cg_update_feedback (read/archive), cg_export_feedback.
- Leaderboards: cg_get_leaderboard (scores, flagged scores, season stats), cg_update_leaderboard_options, cg_update_leaderboard_flagging, cg_moderate_leaderboard_score, cg_reset_leaderboard_season.

## Anything else
cg_schema { search: "..." } finds the API field, cg_graphql runs it.
`;
