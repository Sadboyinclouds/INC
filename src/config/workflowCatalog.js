const WORKFLOW_CATALOG = {
  "agnet-cis": {
    key: "agnet-cis",
    title: "AgNet <-> CIS Primary Workflow",
    description: "Supplier order intake in AgNet followed by inbound warehouse reservation and inventory validation in CIS.",
    defaultCases: 120,
    systems: ["AgNet", "CIS"],
  },
  "cis-ods": {
    key: "cis-ods",
    title: "CIS <-> ODS Bonus Workflow",
    description: "Warehouse order preparation in CIS followed by downstream delivery order creation in ODS.",
    defaultCases: 40,
    systems: ["CIS", "ODS"],
  },
  "full-network": {
    key: "full-network",
    title: "Full Network Day-In-The-Life Workflow",
    description: "Morning inventory intake, afternoon warehouse processing, and evening delivery creation across all systems.",
    defaultCases: 20,
    systems: ["AgNet", "CIS", "ODS"],
  },
};

function getWorkflowDefinition(workflowName) {
  return WORKFLOW_CATALOG[workflowName] || null;
}

function listWorkflowDefinitions() {
  return Object.values(WORKFLOW_CATALOG);
}

module.exports = {
  WORKFLOW_CATALOG,
  getWorkflowDefinition,
  listWorkflowDefinitions,
};
