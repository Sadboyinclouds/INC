const { AgNetCisWorkflow } = require("./agnetCisWorkflow");
const { CisOdsWorkflow } = require("./cisOdsWorkflow");
const { FullNetworkWorkflow } = require("./fullNetworkWorkflow");

function createWorkflow({ workflowDefinition, config, logger, services }) {
  const dependencies = {
    config,
    logger,
    services,
    workflowDefinition,
  };

  if (workflowDefinition.key === "agnet-cis") {
    return new AgNetCisWorkflow(dependencies);
  }

  if (workflowDefinition.key === "cis-ods") {
    return new CisOdsWorkflow(dependencies);
  }

  if (workflowDefinition.key === "full-network") {
    return new FullNetworkWorkflow(dependencies);
  }

  throw new Error(`Unsupported workflow: ${workflowDefinition.key}`);
}

module.exports = {
  createWorkflow,
};
