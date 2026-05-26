function padNumber(value) {
  return String(value).padStart(3, "0");
}

function buildAgnetCisCases(caseCount) {
  const scenarios = [
    "happy-path",
    "happy-path",
    "inventory-reconciliation",
    "invalid-vendor",
    "invalid-product",
    "cis-invalid-product",
    "retry-after-transient-failure",
  ];

  const cases = [];

  for (let index = 0; index < caseCount; index += 1) {
    const scenarioName = scenarios[index % scenarios.length];
    const iterationNumber = index + 1;

    cases.push({
      caseKey: `AGC-${padNumber(iterationNumber)}`,
      workflowName: "agnet-cis",
      scenarioName,
      iterationNumber,
      quantityOrder: 5 + (index % 8),
      reservationQuantity: 20 + (index % 6),
      shipmentId: `AG-SHIP-${padNumber(iterationNumber)}`,
    });
  }

  return cases;
}

function buildCisOdsCases(caseCount) {
  const scenarios = [
    "happy-path",
    "happy-path",
    "invalid-destination",
    "missing-warehouse-order",
    "ods-rejection-review",
  ];

  const cases = [];

  for (let index = 0; index < caseCount; index += 1) {
    const scenarioName = scenarios[index % scenarios.length];
    const iterationNumber = index + 1;

    cases.push({
      caseKey: `COD-${padNumber(iterationNumber)}`,
      workflowName: "cis-ods",
      scenarioName,
      iterationNumber,
      reservationQuantity: 12 + (index % 5),
      warehouseOrderNumber: `WH-CIS-${padNumber(iterationNumber)}`,
    });
  }

  return cases;
}

function buildFullNetworkCases(caseCount) {
  const scenarios = [
    "day-in-the-life",
    "day-in-the-life",
    "evening-delivery-rejected",
    "warehouse-data-mismatch",
  ];

  const cases = [];

  for (let index = 0; index < caseCount; index += 1) {
    const scenarioName = scenarios[index % scenarios.length];
    const iterationNumber = index + 1;

    cases.push({
      caseKey: `NET-${padNumber(iterationNumber)}`,
      workflowName: "full-network",
      scenarioName,
      iterationNumber,
      quantityOrder: 4 + (index % 6),
      reservationQuantity: 16 + (index % 4),
      shipmentId: `NET-SHIP-${padNumber(iterationNumber)}`,
      warehouseOrderNumber: `NET-WH-${padNumber(iterationNumber)}`,
    });
  }

  return cases;
}

function buildCasesForWorkflow(workflowName, caseCount) {
  if (workflowName === "agnet-cis") {
    return buildAgnetCisCases(caseCount);
  }

  if (workflowName === "cis-ods") {
    return buildCisOdsCases(caseCount);
  }

  if (workflowName === "full-network") {
    return buildFullNetworkCases(caseCount);
  }

  throw new Error(`Unknown workflow name: ${workflowName}`);
}

module.exports = {
  buildCasesForWorkflow,
};
