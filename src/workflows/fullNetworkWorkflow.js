const { BaseWorkflow } = require("./baseWorkflow");
const { buildAgnetOrderPayload, buildCisReservationPayload, buildOdsOrderPayload } = require("./payloadBuilders");

class FullNetworkWorkflow extends BaseWorkflow {
  async runPreflight() {
    const steps = [];

    const agnetHealth = await this.services.agnet.healthCheck();
    steps.push(
      this.createStepResult({
        stepName: "AgNet health check",
        systemName: "AgNet",
        method: "GET",
        endpoint: "/health",
        requestPayload: null,
        expectedOutcome: "success",
        response: agnetHealth,
        successMessage: "AgNet responded to the health check.",
        failureMessage: "AgNet health check did not return a success response.",
      })
    );

    const cisHealth = await this.services.cis.healthCheck();
    steps.push(
      this.createStepResult({
        stepName: "CIS health check",
        systemName: "CIS",
        method: "GET",
        endpoint: "/health",
        requestPayload: null,
        expectedOutcome: "success",
        response: cisHealth,
        successMessage: "CIS responded to the health check.",
        failureMessage: "CIS health check did not return a success response.",
      })
    );

    const odsHealth = await this.services.ods.healthCheck();
    steps.push(
      this.createStepResult({
        stepName: "ODS health check",
        systemName: "ODS",
        method: "GET",
        endpoint: "/health",
        requestPayload: null,
        expectedOutcome: "success",
        response: odsHealth,
        successMessage: "ODS responded to the health check.",
        failureMessage: "ODS health check did not return a success response.",
      })
    );

    const agnetVendors = await this.services.agnet.listVendors();
    steps.push(
      this.createStepResult({
        stepName: "AgNet vendor lookup",
        systemName: "AgNet",
        method: "GET",
        endpoint: "/vendors",
        requestPayload: null,
        expectedOutcome: "success",
        response: agnetVendors,
        successMessage: "AgNet returned vendor data for the full-network run.",
        failureMessage: "AgNet vendor lookup failed.",
      })
    );

    const cisInventory = await this.services.cis.getPooledInventory();
    steps.push(
      this.createStepResult({
        stepName: "CIS pooled inventory snapshot",
        systemName: "CIS",
        method: "GET",
        endpoint: "/inventory/pooled",
        requestPayload: null,
        expectedOutcome: "success",
        response: cisInventory,
        successMessage: "CIS returned pooled inventory for the full-network run.",
        failureMessage: "CIS pooled inventory snapshot failed.",
      })
    );

    return steps;
  }

  async executeCase(testCase) {
    const fixture = this.getFixture();
    const catalog = {
      vendorId: fixture.vendorId,
      productId: fixture.productId,
      productName: fixture.productName,
      hierarchy: fixture.hierarchy,
      unit: fixture.unit,
      defaultDestination: fixture.defaultDestination,
    };
    const startedAt = new Date().toISOString();
    const steps = [];

    this.logCaseStart(testCase);

    const agnetPayload = buildAgnetOrderPayload(testCase, {
      ...catalog,
      quantityAvailable: 999,
    });
    const agnetResponse = await this.services.agnet.submitOrder(agnetPayload);
    const agnetStep = this.createStepResult({
      stepName: "Morning: submit AgNet inventory order",
      systemName: "AgNet",
      method: "POST",
      endpoint: "/orders",
      requestPayload: agnetPayload,
      expectedOutcome: "success",
      response: agnetResponse,
      successMessage: "AgNet accepted the morning inventory transfer.",
      failureMessage: "AgNet did not accept the morning inventory transfer.",
    });
    steps.push(agnetStep);

    if (agnetStep.outcome !== "passed") {
      steps.push(
        this.createSkippedStep({
          stepName: "Afternoon: create CIS reservation",
          systemName: "CIS",
          method: "POST",
          endpoint: "/vendors/reservations",
          assertionMessage: "Skipped because the morning AgNet step did not complete.",
          requestPayload: null,
        })
      );
      steps.push(
        this.createSkippedStep({
          stepName: "Evening: create ODS delivery order",
          systemName: "ODS",
          method: "POST",
          endpoint: "/orders",
          assertionMessage: "Skipped because the upstream workflow did not complete.",
          requestPayload: null,
        })
      );
      return this.buildCaseResult({
        testCase,
        startedAt,
        steps,
        status: "failed",
        outcomeReason: "The day-in-the-life workflow stopped during the AgNet stage.",
      });
    }

    const cisPayload = buildCisReservationPayload(testCase, catalog, agnetResponse);
    if (testCase.scenarioName === "warehouse-data-mismatch") {
      cisPayload.items[0].quantity = cisPayload.items[0].quantity + 2;
    }
    const cisResponse = await this.services.cis.createVendorReservation(cisPayload);
    const cisStep = this.createStepResult({
      stepName: "Afternoon: create CIS reservation",
      systemName: "CIS",
      method: "POST",
      endpoint: "/vendors/reservations",
      requestPayload: cisPayload,
      expectedOutcome: "success",
      response: cisResponse,
      successMessage: "CIS accepted the afternoon reservation handoff.",
      failureMessage: "CIS did not accept the afternoon reservation handoff.",
    });
    steps.push(cisStep);

    if (cisStep.outcome !== "passed") {
      steps.push(
        this.createSkippedStep({
          stepName: "Evening: create ODS delivery order",
          systemName: "ODS",
          method: "POST",
          endpoint: "/orders",
          assertionMessage: "Skipped because CIS did not complete the handoff.",
          requestPayload: null,
        })
      );
      return this.buildCaseResult({
        testCase,
        startedAt,
        steps,
        status: "failed",
        outcomeReason: "The day-in-the-life workflow stopped during the CIS stage.",
      });
    }

    const odsPayload = buildOdsOrderPayload(testCase, catalog, cisResponse);
    const odsResponse = await this.services.ods.createOrder(odsPayload);
    const odsExpectedOutcome = testCase.scenarioName === "evening-delivery-rejected" ? "client-error" : "success";
    const odsStep = this.createStepResult({
      stepName: "Evening: create ODS delivery order",
      systemName: "ODS",
      method: "POST",
      endpoint: "/orders",
      requestPayload: odsPayload,
      expectedOutcome: odsExpectedOutcome,
      response: odsResponse,
      successMessage: "ODS handled the evening delivery order as expected.",
      failureMessage: "ODS did not handle the evening delivery order as expected.",
    });
    steps.push(odsStep);

    const status = steps.every((step) => step.outcome === "passed" || step.outcome === "skipped") ? "passed" : "failed";
    const outcomeReason = status === "passed"
      ? "AgNet, CIS, and ODS completed the full-network scenario as expected."
      : "One or more full-network workflow steps failed.";

    return this.buildCaseResult({
      testCase,
      startedAt,
      steps,
      status,
      outcomeReason,
    });
  }
}

module.exports = {
  FullNetworkWorkflow,
};
