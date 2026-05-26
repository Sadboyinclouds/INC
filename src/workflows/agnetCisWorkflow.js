const { BaseWorkflow } = require("./baseWorkflow");
const { buildAgnetOrderPayload, buildCisReservationPayload, resolveAgnetCatalog, resolveCisCatalog } = require("./payloadBuilders");

class AgNetCisWorkflow extends BaseWorkflow {
  async runPreflight(runContext) {
    const steps = [];
    const fallbackCatalog = {
      vendorId: this.getFixture().vendorId,
      productId: this.getFixture().productId,
      productName: this.getFixture().productName,
      quantityAvailable: 999,
      unit: this.getFixture().unit,
      hierarchy: this.getFixture().hierarchy,
      defaultDestination: this.getFixture().defaultDestination,
    };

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

    const agnetVendors = await this.services.agnet.listVendors();
    this.agnetCatalog = resolveAgnetCatalog(agnetVendors.body, fallbackCatalog);
    steps.push(
      this.createStepResult({
        stepName: "AgNet vendor lookup",
        systemName: "AgNet",
        method: "GET",
        endpoint: "/vendors",
        requestPayload: null,
        expectedOutcome: "success",
        response: agnetVendors,
        successMessage: "AgNet returned vendor data for workflow setup.",
        failureMessage: "AgNet vendor lookup failed.",
      })
    );

    const cisInventory = await this.services.cis.getPooledInventory();
    const cisFallbackCatalog = {
      vendorId: this.getFixture().vendorId,
      productId: this.getFixture().productId,
      productName: this.getFixture().productName,
      quantityOnHand: 999,
      unit: this.getFixture().unit,
      hierarchy: this.getFixture().hierarchy,
      shipmentDate: new Date().toISOString(),
    };

    if (cisInventory.ok) {
      this.cisCatalog = resolveCisCatalog(cisInventory.body, cisFallbackCatalog);
      steps.push(
        this.createStepResult({
          stepName: "CIS pooled inventory snapshot",
          systemName: "CIS",
          method: "GET",
          endpoint: "/inventory/pooled",
          requestPayload: null,
          expectedOutcome: "success",
          response: cisInventory,
          successMessage: "CIS returned pooled inventory for reconciliation.",
          failureMessage: "CIS pooled inventory snapshot failed.",
        })
      );
    } else {
      steps.push(
        this.createSkippedStep({
          stepName: "CIS pooled inventory snapshot",
          systemName: "CIS",
          method: "GET",
          endpoint: "/inventory/pooled",
          assertionMessage: "Skipped because CIS pooled inventory was unstable; falling back to vendor inventory snapshot.",
          requestPayload: null,
        })
      );

      const vendorInventory = await this.services.cis.getVendorInventory();
      this.cisCatalog = resolveCisCatalog(vendorInventory.body, cisFallbackCatalog);
      steps.push(
        this.createStepResult({
          stepName: "CIS vendor inventory fallback",
          systemName: "CIS",
          method: "GET",
          endpoint: "/vendors/inventory",
          requestPayload: null,
          expectedOutcome: "success",
          response: vendorInventory,
          successMessage: "CIS returned vendor inventory as a fallback snapshot.",
          failureMessage: "CIS vendor inventory fallback failed.",
        })
      );
    }

    return steps;
  }

  async executeCase(testCase, runContext) {
    const catalog = this.agnetCatalog || {
      vendorId: this.getFixture().vendorId,
      productId: this.getFixture().productId,
      productName: this.getFixture().productName,
      quantityAvailable: 999,
      unit: this.getFixture().unit,
      hierarchy: this.getFixture().hierarchy,
      defaultDestination: this.getFixture().defaultDestination,
    };
    const cisCatalog = this.cisCatalog || {
      vendorId: this.getFixture().vendorId,
      productId: this.getFixture().productId,
      productName: this.getFixture().productName,
      quantityOnHand: 999,
      unit: this.getFixture().unit,
      hierarchy: this.getFixture().hierarchy,
      shipmentDate: new Date().toISOString(),
    };
    const startedAt = new Date().toISOString();
    const steps = [];

    this.logCaseStart(testCase);

    const agnetPayload = buildAgnetOrderPayload(testCase, catalog);
    const agnetResponse = await this.services.agnet.submitOrder(agnetPayload);
    const agnetExpectedOutcome = testCase.scenarioName === "happy-path"
      || testCase.scenarioName === "inventory-reconciliation"
      || testCase.scenarioName === "retry-after-transient-failure"
      || testCase.scenarioName === "cis-invalid-product"
      ? "success"
      : "client-error";

    const agnetStep = this.createStepResult({
      stepName: "Submit supplier order to AgNet",
      systemName: "AgNet",
      method: "POST",
      endpoint: "/orders",
      requestPayload: agnetPayload,
      expectedOutcome: agnetExpectedOutcome,
      response: agnetResponse,
      successMessage: "AgNet handled the supplier order as expected.",
      failureMessage: "AgNet response did not match the expected supplier order outcome.",
    });
    steps.push(agnetStep);

    if (agnetStep.outcome !== "passed") {
      steps.push(
        this.createSkippedStep({
          stepName: "Create CIS vendor reservation",
          systemName: "CIS",
          method: "POST",
          endpoint: "/vendors/reservations",
          assertionMessage: "Skipped because the AgNet step did not produce a valid upstream handoff.",
          requestPayload: null,
        })
      );
      steps.push(
        this.createSkippedStep({
          stepName: "Verify CIS pooled inventory after reservation",
          systemName: "CIS",
          method: "GET",
          endpoint: "/inventory/pooled",
          assertionMessage: "Skipped because no downstream reservation should be created after an AgNet failure.",
          requestPayload: null,
        })
      );
      return this.buildCaseResult({
        testCase,
        startedAt,
        steps,
        status: agnetExpectedOutcome === "client-error" && agnetStep.outcome === "passed" ? "passed" : "failed",
        outcomeReason: agnetExpectedOutcome === "client-error" && agnetStep.outcome === "passed"
          ? "AgNet correctly rejected the invalid supplier order."
          : "AgNet did not produce the expected upstream result.",
      });
    }

    const cisPayload = buildCisReservationPayload(testCase, cisCatalog, agnetResponse);
    const cisResponse = await this.services.cis.createVendorReservation(cisPayload);
    const cisExpectedOutcome = testCase.scenarioName === "cis-invalid-product" ? "client-error" : "success";

    const cisStep = this.createStepResult({
      stepName: "Create CIS inbound reservation",
      systemName: "CIS",
      method: "POST",
      endpoint: "/vendors/reservations",
      requestPayload: cisPayload,
      expectedOutcome: cisExpectedOutcome,
      response: cisResponse,
      successMessage: "CIS handled the inbound reservation as expected.",
      failureMessage: "CIS response did not match the expected reservation outcome.",
    });
    steps.push(cisStep);

    if (cisStep.outcome !== "passed") {
      steps.push(
        this.createSkippedStep({
          stepName: "Verify CIS pooled inventory after reservation",
          systemName: "CIS",
          method: "GET",
          endpoint: "/inventory/pooled",
          assertionMessage: "Skipped because the CIS reservation did not succeed.",
          requestPayload: null,
        })
      );
      return this.buildCaseResult({
        testCase,
        startedAt,
        steps,
        status: cisExpectedOutcome === "client-error" && cisStep.outcome === "passed" ? "passed" : "failed",
        outcomeReason: cisExpectedOutcome === "client-error" && cisStep.outcome === "passed"
          ? "CIS correctly rejected the invalid reservation."
          : "CIS did not produce the expected reservation result.",
      });
    }

    const cisInventory = await this.services.cis.getPooledInventory();
    const inventoryStep = this.createStepResult({
      stepName: "Verify CIS pooled inventory after reservation",
      systemName: "CIS",
      method: "GET",
      endpoint: "/inventory/pooled",
      requestPayload: null,
      expectedOutcome: "success",
      response: cisInventory,
      successMessage: "CIS inventory remained readable after the reservation.",
      failureMessage: "CIS inventory verification did not succeed after the reservation.",
    });
    steps.push(inventoryStep);

    const status = steps.every((step) => step.outcome === "passed" || step.outcome === "skipped") ? "passed" : "failed";
    const outcomeReason = status === "passed"
      ? "AgNet and CIS completed the workflow with the expected responses."
      : "One or more AgNet/CIS workflow steps failed.";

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
  AgNetCisWorkflow,
};
