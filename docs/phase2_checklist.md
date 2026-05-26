# Phase 2 Rubric Checklist

Use this file when reviewing the submission against the Phase 2 grading criteria.

## Requirement A

Run 100+ automated integration tests.

- Implementation: `src/config/workflowCatalog.js`, `src/tests/testCaseFactory.js`, `src/tests/testRunner.js`
- Evidence:
  - `agnet-cis` default case count is 120.
  - `cis-ods` default case count is 40.
  - `full-network` default case count is 20.
- Command:
  - `node src/index.js agnet-cis`

## Requirement B

Catch responses and react to them.

- Implementation: `src/services/baseApiService.js`, `src/utils/resultEvaluator.js`, `src/workflows/*.js`
- Evidence:
  - Every API call returns a captured response object.
  - Workflow logic branches on success, client error, and skipped downstream steps.
  - Case results record expected vs actual outcomes.

## Requirement C

Store test results in a database.

- Implementation: `src/database/schema.js`, `src/database/database.js`
- Evidence:
  - `test_runs` stores run summaries.
  - `test_cases` stores per-case status and timestamps.
  - `test_steps` stores each API call, status, body, headers, and execution time.
  - SQLite output file: `phase2-results.sqlite`

## Requirement D

Documentation and AI prompts.

- Implementation: `docs/phase2_architecture.md`, `docs/phase2_ai_prompts.md`, `docs/investigation.md`, `docs/ai_prompts.md`
- Evidence:
  - Phase 2 architecture is documented.
  - Phase 2 prompt history is documented.
  - Phase 1 documents remain available for background context.

## Bonus Workflow 1

CIS -> ODS workflow.

- Implementation: `src/workflows/cisOdsWorkflow.js`
- Evidence:
  - Separate workflow from AgNet -> CIS.
  - Includes reservation creation and ODS delivery order creation.

## Bonus Workflow 2

Full network day-in-the-life workflow.

- Implementation: `src/workflows/fullNetworkWorkflow.js`
- Evidence:
  - Morning AgNet step.
  - Afternoon CIS step.
  - Evening ODS step.

## Terminal-First Execution

- Implementation: `src/index.js`, `package.json`
- Evidence:
  - Runs from `node src/index.js ...`
  - NPM scripts are provided for quick professor review.

## Notes

- Dry-run mode is the default so the suite can be demonstrated without live credentials.
- Live mode is supported, but live behavior still depends on hosted service stability and valid API keys.
