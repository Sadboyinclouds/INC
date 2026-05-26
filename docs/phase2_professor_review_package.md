# Phase 2 Professor Review Package

## Repository Location

Updated GitHub branch:

- `https://github.com/Sadboyinclouds/INC/tree/phase2-delivery`

Local workspace:

- `C:\Users\Nischey\Desktop\updated-phase1-project\updated-phase1-project`

The Phase 2 implementation is on the `phase2-delivery` branch because the remote `main` branch was not the same history as this workspace when Phase 2 work was completed. This avoided overwriting existing remote work.

## Short Answer

Phase 2 is implemented and verified in dry-run mode.

The suite:

- runs 100+ cases automatically
- reacts to upstream responses
- persists run history in SQLite
- emits summary reports in `reports/`
- keeps ODS separate from the required AgNet/CIS path

Live connectivity is still dependent on the external hosted services.

## What The Professor Asked For

### 1. Where is the updated repo?

The updated repo is on GitHub in the `phase2-delivery` branch:

- `https://github.com/Sadboyinclouds/INC/tree/phase2-delivery`

### 2. What did the Phase 2 suite do?

The suite ran these workflows:

- `agnet-cis`
- `cis-ods`
- `full-network`

The required workflow remains centered on AgNet and CIS. ODS is separated into a bonus workflow and is not forced into the required path.

### 3. How does the suite handle the third-party weirdness?

The harness now handles unstable endpoint behavior in two ways:

- request-level retries with backoff
- optional inter-case throttling

Current controls:

- `BaseApiService` retries retriable network/status failures up to 3 times
- retry delay increases by attempt (`250ms`, `500ms`, `750ms`)
- `TEST_CASE_DELAY_MS` can pause between cases to reduce stress on unstable endpoints

That means the harness does not assume the third-party systems are always healthy. It expects intermittent failures and reacts to them.

## Evidence Summary

### Latest primary workflow run

- Command: `npm run phase2:agnet-cis`
- Mode: dry run
- Cases: `120/120`
- Result: `completed`
- Passed: `120`
- Failed: `0`
- API calls: `364`

Report file:

- `reports/agnet-cis-2026-05-26T07-53-46-452Z.md`

Log file:

- `logs/agnet-cis-2026-05-26T07-53-46-452Z.log`

### Latest bonus CIS/ODS run

- Command: `npm run phase2:cis-ods`
- Mode: dry run
- Cases: `40/40`
- Result: `completed`
- Passed: `40`
- Failed: `0`

Report file:

- `reports/cis-ods-2026-05-26T07-54-02-184Z.md`

Log file:

- `logs/cis-ods-2026-05-26T07-54-02-184Z.log`

### Latest full-network run

- Command: `npm run phase2:full-network`
- Mode: dry run
- Cases: `20/20`
- Result: `completed`
- Passed: `20`
- Failed: `0`

Report file:

- `reports/full-network-2026-05-26T07-54-02-197Z.md`

Log file:

- `logs/full-network-2026-05-26T07-54-02-197Z.log`

### Latest live connectivity check

- Command: `npm run phase2:verify-live`
- Result: `0/7` passed

Reason:

- AgNet, CIS, and ODS endpoints were unreachable from this workspace during testing

Log file:

- `logs/verify-live-2026-05-19T06-28-22-915Z.log`

## What To Screenshot For Submission

Use screenshots from these exact artifacts:

- the terminal showing `npm run phase2:agnet-cis` completing `120/120`
- the terminal showing `npm run phase2:cis-ods` completing `40/40`
- the terminal showing `npm run phase2:full-network` completing `20/20`
- the log file excerpt showing case execution and result recording
- the JSON or Markdown summary file for the run
- the SQLite file name `phase2-results.sqlite`

## Exact Run Output

Primary workflow summary:

```text
Run Key: agnet-cis-2026-05-26T07-53-46-452Z
Workflow: AgNet <-> CIS Primary Workflow
Mode: Dry run
Status: completed
Cases: 120/120
Passed: 120
Failed: 0
Skipped: 0
API Calls: 364
```

## Why This Still Counts As Phase 2

This is systems testing, not just endpoint testing, because the suite:

- coordinates multiple systems in sequence
- records downstream and upstream outcomes
- skips follow-on steps when earlier steps fail
- stores test evidence for later review

That is the behavior the Phase 2 rubric is asking for.

## Files To Review

- [Architecture](phase2_architecture.md)
- [Rubric Checklist](phase2_checklist.md)
- [Demo Runbook](phase2_demo_runbook.md)
- [AI Prompt Log](phase2_ai_prompts.md)
- [Final Status Report](phase2_final_status_report.md)

