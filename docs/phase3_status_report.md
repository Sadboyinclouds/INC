# Phase 3 Status Report

## Purpose

Phase 3 adds a lightweight browser-based admin dashboard on top of the existing Phase 2 engine. The goal is to give the test administrator a simple way to launch runs, reset the dashboard state, and view the most recent run results without replacing the terminal-based test harness.

## What Was Added

### Browser dashboard

The new UI is a single-page dashboard served by Node from `src/web/server.js`.

It provides:

- a workflow selector
- case-count control
- dry-run / live mode selection
- a launch button
- a dashboard reset button
- a recent reports table
- a live output panel

### Launch behavior

When the user launches a run from the browser, the dashboard spawns the existing Phase 2 CLI runner in the background.

The dashboard does not reimplement the Phase 2 test logic. It delegates to the same engine used by the terminal scripts.

### Reset behavior

The reset control clears the current dashboard state and resets the live display.

This keeps the admin view clean without deleting evidence files from the repository.

## Files Added Or Updated

- `src/web/server.js`
- `package.json`
- `README.md`
- `.gitignore`
- `scripts/start_phase3_ui.ps1`

## Launch Command

```powershell
npm run phase3:ui
```

The launcher starts the dashboard and opens `http://127.0.0.1:5050` by default.

## Phase 2 Engine Reuse

The UI uses the existing Phase 2 machinery:

- `src/index.js`
- `src/tests/testRunner.js`
- `src/services/*`
- `src/workflows/*`
- `reports/`
- `logs/`
- `phase2-results.sqlite`

That keeps the UI thin and lowers the risk of introducing a second, separate test engine.

## Why This Supports Extra Credit

This Phase 3 work adds the exact kind of TA/admin entry point described in the project scope:

- simple web UI
- launch support
- reset support
- results visibility

It sits on top of the Phase 2 test harness instead of replacing it.

## Verification Status

The dashboard has been smoke-tested locally and verified with:

- `GET /api/dashboard` returning the latest report metadata
- `POST /api/run` launching a background CLI workflow
- a completed dry-run `AgNet <-> CIS` case set from the browser

The dashboard should be demonstrated with:

1. Starting `npm run phase3:ui`
2. Opening `http://127.0.0.1:5050`
3. Launching a dry-run `AgNet <-> CIS` case set
4. Confirming the output panel and recent reports table update

## Notes For Review

- The UI is intentionally minimal and stable rather than feature-heavy.
- It is a browser entry point over the existing Phase 2 engine, which keeps the scoring surface small and predictable.
- `TEST_CASE_DELAY_MS` can be used to throttle test execution when the third-party systems are slow or intermittently unresponsive.
