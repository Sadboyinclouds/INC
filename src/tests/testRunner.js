const { performance } = require("node:perf_hooks");
const { buildCasesForWorkflow } = require("./testCaseFactory");
const { printSummary, writeSummaryReport } = require("../utils/summaryReporter");

class TestRunner {
  constructor({ config, database, logger, workflowDefinition, workflow }) {
    this.config = config;
    this.database = database;
    this.logger = logger;
    this.workflowDefinition = workflowDefinition;
    this.workflow = workflow;
  }

  async run({ caseCount }) {
    const startedAt = new Date().toISOString();
    const runStartedAt = performance.now();
    const runId = this.database.createRun({
      runKey: this.workflow.runKey,
      workflowName: this.workflowDefinition.key,
      workflowTitle: this.workflowDefinition.title,
      status: "running",
      targetCaseCount: caseCount,
      startedAt,
      config: {
        dryRun: this.config.dryRun,
        requestTimeoutMs: this.config.requestTimeoutMs,
        caseDelayMs: this.config.caseDelayMs,
        agnetBaseUrl: this.config.agnetBaseUrl,
        cisBaseUrl: this.config.cisBaseUrl,
        odsBaseUrl: this.config.odsBaseUrl,
        systems: this.workflowDefinition.systems,
      },
      notes: this.config.dryRun ? "Dry-run mode enabled." : "Live integration mode enabled.",
    });

    const runContext = {
      runId,
      runKey: this.workflow.runKey,
      caseCount,
      fixture: this.config.fixture,
      dryRun: this.config.dryRun,
      caseDelayMs: this.config.caseDelayMs || 0,
    };

    const preflightSteps = await this.workflow.runPreflight(runContext);
    let stepOrder = 1;
    let totalApiCallCount = 0;
    let totalResponseTimeMs = 0;
    let passedCaseCount = 0;
    let failedCaseCount = 0;
    let skippedCaseCount = 0;

    for (const step of preflightSteps) {
      this.database.recordStep({
        ...step,
        runId,
        testCaseId: null,
        phase: "preflight",
        stepOrder,
      });

      stepOrder += 1;

      if (step.outcome !== "skipped") {
        totalApiCallCount += 1;
        totalResponseTimeMs += step.responseTimeMs || 0;
      }
    }

    const testCases = buildCasesForWorkflow(this.workflowDefinition.key, caseCount);

    for (const testCase of testCases) {
      const caseStartedAt = new Date().toISOString();
      const caseId = this.database.createTestCase({
        runId,
        caseKey: testCase.caseKey,
        workflowName: testCase.workflowName,
        scenarioName: testCase.scenarioName,
        iterationNumber: testCase.iterationNumber,
        status: "running",
        startedAt: caseStartedAt,
        context: testCase,
      });

      this.logger.info(`Executing test case ${testCase.caseKey}`, {
        scenarioName: testCase.scenarioName,
      });

      const result = await this.workflow.executeCase(testCase, runContext);

      for (const step of result.steps) {
        this.database.recordStep({
          ...step,
          runId,
          testCaseId: caseId,
          phase: "workflow",
          stepOrder,
        });

        stepOrder += 1;

        if (step.outcome !== "skipped") {
          totalApiCallCount += 1;
          totalResponseTimeMs += step.responseTimeMs || 0;
        }
      }

      this.database.completeTestCase(caseId, {
        status: result.status,
        outcomeReason: result.outcomeReason,
        finishedAt: result.finishedAt,
        durationMs: result.durationMs,
      });

      if (result.status === "passed") {
        passedCaseCount += 1;
      } else if (result.status === "failed") {
        failedCaseCount += 1;
      } else {
        skippedCaseCount += 1;
      }

      if (this.config.caseDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, this.config.caseDelayMs));
      }
    }

    const finishedAt = new Date().toISOString();
    const totalDurationMs = Math.round(performance.now() - runStartedAt);
    const executedCaseCount = testCases.length;
    const totalStepCount = stepOrder - 1;
    const averageResponseTimeMs =
      totalApiCallCount > 0 ? Math.round((totalResponseTimeMs / totalApiCallCount) * 100) / 100 : 0;
    const status = failedCaseCount > 0 ? "completed_with_failures" : "completed";

    const summary = {
      runId,
      runKey: this.workflow.runKey,
      workflowName: this.workflowDefinition.key,
      workflowTitle: this.workflowDefinition.title,
      dryRun: this.config.dryRun,
      status,
      targetCaseCount: caseCount,
      executedCaseCount,
      passedCaseCount,
      failedCaseCount,
      skippedCaseCount,
      totalStepCount,
      totalApiCallCount,
      totalDurationMs,
      averageResponseTimeMs,
      startedAt,
      finishedAt,
      databaseFilePath: this.config.databaseFilePath,
      logFilePath: this.logger.logFilePath,
      notes: failedCaseCount > 0 ? "One or more workflow cases failed." : "All workflow cases passed.",
    };

    const reportFiles = writeSummaryReport(summary, this.config.reportsDirectoryPath);
    summary.reportFilePath = reportFiles.jsonFilePath;
    summary.reportMarkdownFilePath = reportFiles.markdownFilePath;

    this.database.completeRun(runId, summary);
    printSummary(summary);

    return summary;
  }
}

module.exports = {
  TestRunner,
};
