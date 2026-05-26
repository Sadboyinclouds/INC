const { BaseWorkflow } = require("./baseWorkflow");
const { buildCisReservationPayload, buildOdsOrderPayload } = require("./payloadBuilders");

class CisOdsWorkflow extends BaseWorkflow {
  async runPreflight() {
    const steps = [];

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
        successMessage: "CIS returned pooled inventory for the downstream workflow.",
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

    const cisPayload = buildCisReservationPayload(testCase, catalog, {
      body: {
        orderId: `${testCase.caseKey}-PREP`,
      },
    });

    if (testCase.scenarioName === "missing-warehouse-order") {
      cisPayload.items[0].quantity = 0;
      delete cisPayload.shipmentId;
    }

    const cisResponse = await this.services.cis.createVendorReservation(cisPayload);
    const cisExpectedOutcome = testCase.scenarioName === "missing-warehouse-order" ? "client-error" : "success";

    const cisStep = this.createStepResult({
      stepName: "Create CIS warehouse reservation",
      systemName: "CIS",
      method: "POST",
      endpoint: "/vendors/reservations",
      requestPayload: cisPayload,
      expectedOutcome: cisExpectedOutcome,
      response: cisResponse,
      successMessage: "CIS handled the warehouse reservation as expected.",
      failureMessage: "CIS response did not match the expected warehouse reservation outcome.",
    });
    steps.push(cisStep);

    if (cisStep.outcome !== "passed") {
      steps.push(
        this.createSkippedStep({
          stepName: "Create ODS delivery order",
          systemName: "ODS",
          method: "POST",
          endpoint: "/orders",
          assertionMessage: "Skipped because the CIS reservation did not produce a usable downstream handoff.",
          requestPayload: null,
        })
      );
      return this.buildCaseResult({
        testCase,
        startedAt,
        steps,
        status: cisExpectedOutcome === "client-error" && cisStep.outcome === "passed" ? "passed" : "failed",
        outcomeReason: cisExpectedOutcome === "client-error" && cisStep.outcome === "passed"
          ? "CIS correctly rejected the incomplete warehouse reservation."
          : "CIS did not produce the expected warehouse reservation result.",
      });
    }

    const odsPayload = buildOdsOrderPayload(testCase, catalog, cisResponse);
    if (testCase.scenarioName === "ods-rejection-review") {
      delete odsPayload.destination.postalCode;
    }
    const odsResponse = await this.services.ods.createOrder(odsPayload);
    const odsExpectedOutcome = testCase.scenarioName === "ods-rejection-review" || testCase.scenarioName === "invalid-destination"
      ? "client-error"
      : "success";

    const odsStep = this.createStepResult({
      stepName: "Create ODS delivery order",
      systemName: "ODS",
      method: "POST",
      endpoint: "/orders",
      requestPayload: odsPayload,
      expectedOutcome: odsExpectedOutcome,
      response: odsResponse,
      successMessage: "ODS handled the delivery order as expected.",
      failureMessage: "ODS response did not match the expected delivery order outcome.",
    });
    steps.push(odsStep);

    const status = steps.every((step) => step.outcome === "passed" || step.outcome === "skipped") ? "passed" : "failed";
    const outcomeReason = status === "passed"
      ? "CIS and ODS completed the downstream workflow as expected."
      : "One or more CIS/ODS workflow steps failed.";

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
  CisOdsWorkflow,
};
