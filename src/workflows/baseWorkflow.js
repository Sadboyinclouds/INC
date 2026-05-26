const { buildStepResult, createSkippedStep } = require("../utils/resultEvaluator");

class BaseWorkflow {
  constructor({ config, logger, services, workflowDefinition }) {
    this.config = config;
    this.logger = logger;
    this.services = services;
    this.workflowDefinition = workflowDefinition;
  }

  createStepResult(options) {
    return buildStepResult(options);
  }

  createSkippedStep(options) {
    return createSkippedStep(options);
  }

  buildCaseResult({
    testCase,
    startedAt,
    steps,
    status,
    outcomeReason,
    notes = null,
  }) {
    return {
      status,
      outcomeReason,
      finishedAt: new Date().toISOString(),
      durationMs: Math.max(0, Date.now() - new Date(startedAt).getTime()),
      steps,
      notes,
      metadata: {
        caseKey: testCase.caseKey,
        scenarioName: testCase.scenarioName,
        workflowName: testCase.workflowName,
        iterationNumber: testCase.iterationNumber,
      },
    };
  }

  getFixture() {
    return this.config.fixture;
  }

  logCaseStart(testCase) {
    this.logger.info(`Executing ${testCase.caseKey}`, {
      workflowName: testCase.workflowName,
      scenarioName: testCase.scenarioName,
      iterationNumber: testCase.iterationNumber,
    });
  }
}

module.exports = {
  BaseWorkflow,
};
