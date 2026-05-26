const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { SCHEMA_STATEMENTS } = require("./schema");
const { safeJsonStringify } = require("../utils/json");

class Phase2Database {
  constructor(databaseFilePath) {
    fs.mkdirSync(path.dirname(databaseFilePath), { recursive: true });
    this.database = new DatabaseSync(databaseFilePath);
    this.database.exec("PRAGMA journal_mode = WAL;");
    this.database.exec("PRAGMA busy_timeout = 5000;");

    for (const statement of SCHEMA_STATEMENTS) {
      this.database.exec(statement);
    }
  }

  createRun(run) {
    const statement = this.database.prepare(`
      INSERT INTO test_runs (
        run_key,
        workflow_name,
        workflow_title,
        status,
        target_case_count,
        started_at,
        config_json,
        notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    statement.run(
      run.runKey,
      run.workflowName,
      run.workflowTitle,
      run.status,
      run.targetCaseCount,
      run.startedAt,
      safeJsonStringify(run.config),
      run.notes || null
    );

    return this.database.prepare("SELECT last_insert_rowid() AS id").get().id;
  }

  completeRun(runId, summary) {
    const statement = this.database.prepare(`
      UPDATE test_runs
      SET status = ?,
          executed_case_count = ?,
          passed_case_count = ?,
          failed_case_count = ?,
          skipped_case_count = ?,
          total_step_count = ?,
          total_api_call_count = ?,
          total_duration_ms = ?,
          average_response_time_ms = ?,
          finished_at = ?,
          notes = ?
      WHERE id = ?
    `);

    statement.run(
      summary.status,
      summary.executedCaseCount,
      summary.passedCaseCount,
      summary.failedCaseCount,
      summary.skippedCaseCount,
      summary.totalStepCount,
      summary.totalApiCallCount,
      summary.totalDurationMs,
      summary.averageResponseTimeMs,
      summary.finishedAt,
      summary.notes || null,
      runId
    );
  }

  createTestCase(testCase) {
    const statement = this.database.prepare(`
      INSERT INTO test_cases (
        run_id,
        case_key,
        workflow_name,
        scenario_name,
        iteration_number,
        status,
        started_at,
        context_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    statement.run(
      testCase.runId,
      testCase.caseKey,
      testCase.workflowName,
      testCase.scenarioName,
      testCase.iterationNumber,
      testCase.status,
      testCase.startedAt,
      safeJsonStringify(testCase.context)
    );

    return this.database.prepare("SELECT last_insert_rowid() AS id").get().id;
  }

  completeTestCase(testCaseId, result) {
    const statement = this.database.prepare(`
      UPDATE test_cases
      SET status = ?,
          outcome_reason = ?,
          finished_at = ?,
          duration_ms = ?
      WHERE id = ?
    `);

    statement.run(
      result.status,
      result.outcomeReason,
      result.finishedAt,
      result.durationMs,
      testCaseId
    );
  }

  recordStep(step) {
    const statement = this.database.prepare(`
      INSERT INTO test_steps (
        run_id,
        test_case_id,
        phase,
        step_order,
        step_name,
        system_name,
        method,
        endpoint,
        outcome,
        assertion_message,
        request_payload_json,
        response_status,
        response_time_ms,
        response_headers_json,
        response_body_json,
        error_message,
        started_at,
        finished_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    statement.run(
      step.runId,
      step.testCaseId || null,
      step.phase,
      step.stepOrder,
      step.stepName,
      step.systemName,
      step.method,
      step.endpoint,
      step.outcome,
      step.assertionMessage || null,
      safeJsonStringify(step.requestPayload),
      step.status,
      step.responseTimeMs || 0,
      safeJsonStringify(step.responseHeaders),
      safeJsonStringify(step.responseBody),
      step.errorMessage || null,
      step.startedAt,
      step.finishedAt
    );
  }

  getRunById(runId) {
    return this.database.prepare("SELECT * FROM test_runs WHERE id = ?").get(runId) || null;
  }

  listRecentRuns(limit = 10) {
    return this.database
      .prepare("SELECT * FROM test_runs ORDER BY id DESC LIMIT ?")
      .all(limit);
  }

  close() {
    this.database.close();
  }
}

module.exports = {
  Phase2Database,
};
