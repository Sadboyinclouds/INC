const SCHEMA_STATEMENTS = [
  `
    CREATE TABLE IF NOT EXISTS test_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_key TEXT NOT NULL UNIQUE,
      workflow_name TEXT NOT NULL,
      workflow_title TEXT NOT NULL,
      status TEXT NOT NULL,
      target_case_count INTEGER NOT NULL,
      executed_case_count INTEGER NOT NULL DEFAULT 0,
      passed_case_count INTEGER NOT NULL DEFAULT 0,
      failed_case_count INTEGER NOT NULL DEFAULT 0,
      skipped_case_count INTEGER NOT NULL DEFAULT 0,
      total_step_count INTEGER NOT NULL DEFAULT 0,
      total_api_call_count INTEGER NOT NULL DEFAULT 0,
      total_duration_ms INTEGER NOT NULL DEFAULT 0,
      average_response_time_ms REAL NOT NULL DEFAULT 0,
      started_at TEXT NOT NULL,
      finished_at TEXT,
      config_json TEXT,
      notes TEXT
    );
  `,
  `
    CREATE TABLE IF NOT EXISTS test_cases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id INTEGER NOT NULL,
      case_key TEXT NOT NULL,
      workflow_name TEXT NOT NULL,
      scenario_name TEXT NOT NULL,
      iteration_number INTEGER NOT NULL,
      status TEXT NOT NULL,
      outcome_reason TEXT,
      started_at TEXT NOT NULL,
      finished_at TEXT,
      duration_ms INTEGER NOT NULL DEFAULT 0,
      context_json TEXT,
      FOREIGN KEY (run_id) REFERENCES test_runs (id)
    );
  `,
  `
    CREATE TABLE IF NOT EXISTS test_steps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id INTEGER NOT NULL,
      test_case_id INTEGER,
      phase TEXT NOT NULL,
      step_order INTEGER NOT NULL,
      step_name TEXT NOT NULL,
      system_name TEXT NOT NULL,
      method TEXT NOT NULL,
      endpoint TEXT NOT NULL,
      outcome TEXT NOT NULL,
      assertion_message TEXT,
      request_payload_json TEXT,
      response_status INTEGER,
      response_time_ms INTEGER NOT NULL DEFAULT 0,
      response_headers_json TEXT,
      response_body_json TEXT,
      error_message TEXT,
      started_at TEXT NOT NULL,
      finished_at TEXT NOT NULL,
      FOREIGN KEY (run_id) REFERENCES test_runs (id),
      FOREIGN KEY (test_case_id) REFERENCES test_cases (id)
    );
  `,
  "CREATE INDEX IF NOT EXISTS idx_test_cases_run_id ON test_cases (run_id);",
  "CREATE INDEX IF NOT EXISTS idx_test_steps_run_id ON test_steps (run_id);",
  "CREATE INDEX IF NOT EXISTS idx_test_steps_case_id ON test_steps (test_case_id);",
];

module.exports = {
  SCHEMA_STATEMENTS,
};
