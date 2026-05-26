const { loadRuntimeConfig, parsePositiveInteger } = require("./config/runtimeConfig");
const { listWorkflowDefinitions, getWorkflowDefinition } = require("./config/workflowCatalog");
const { Phase2Database } = require("./database/database");
const { AgnetService } = require("./services/agnetService");
const { CisService } = require("./services/cisService");
const { OdsService } = require("./services/odsService");
const { Logger } = require("./utils/logger");
const { TestRunner } = require("./tests/testRunner");
const { createWorkflow } = require("./workflows/workflowFactory");

function parseArgs(argv) {
  const result = {
    workflowName: null,
    caseCount: null,
    dryRun: undefined,
    list: false,
    help: false,
    verifyLive: false,
    databaseFilePath: null,
    logsDirectoryPath: null,
    reportsDirectoryPath: null,
    requestTimeoutMs: null,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "--list") {
      result.list = true;
      continue;
    }

    if (arg === "--help" || arg === "-h") {
      result.help = true;
      continue;
    }

    if (arg === "--verify-live" || arg === "verify-live") {
      result.verifyLive = true;
      continue;
    }

    if (arg === "--dry-run") {
      result.dryRun = true;
      continue;
    }

    if (arg === "--live") {
      result.dryRun = false;
      continue;
    }

    if (arg.startsWith("--cases=")) {
      result.caseCount = parsePositiveInteger(arg.split("=")[1], result.caseCount);
      continue;
    }

    if (arg === "--cases") {
      result.caseCount = parsePositiveInteger(argv[index + 1], result.caseCount);
      index += 1;
      continue;
    }

    if (arg.startsWith("--db=")) {
      result.databaseFilePath = arg.split("=")[1];
      continue;
    }

    if (arg.startsWith("--logs=")) {
      result.logsDirectoryPath = arg.split("=")[1];
      continue;
    }

    if (arg.startsWith("--reports=")) {
      result.reportsDirectoryPath = arg.split("=")[1];
      continue;
    }

    if (arg.startsWith("--timeout=")) {
      result.requestTimeoutMs = parsePositiveInteger(arg.split("=")[1], result.requestTimeoutMs);
      continue;
    }

    if (!result.workflowName && !arg.startsWith("--")) {
      result.workflowName = arg;
    }
  }

  return result;
}

function printHelp() {
  console.log("Phase 2 Automated Integration Test Suite");
  console.log("");
  console.log("Usage:");
  console.log("  node src/index.js --list");
  console.log("  node src/index.js verify-live");
  console.log("  node src/index.js agnet-cis --cases=120 --dry-run");
  console.log("  node src/index.js cis-ods --cases=40 --dry-run");
  console.log("  node src/index.js full-network --cases=20 --dry-run");
  console.log("  node src/index.js agnet-cis --cases=120 --live");
  console.log("");
  console.log("Flags:");
  console.log("  --dry-run       Use synthetic responses instead of calling live APIs.");
  console.log("  --live          Use live APIs with the configured base URLs and API keys.");
  console.log("  --db=PATH       Override the SQLite output file.");
  console.log("  --logs=PATH     Override the logs directory.");
  console.log("  --reports=PATH  Override the reports directory.");
  console.log("  --timeout=MS    Override the request timeout in milliseconds.");
}

function printWorkflowList() {
  console.log("Available workflows:");
  for (const workflow of listWorkflowDefinitions()) {
    console.log(`- ${workflow.key}: ${workflow.title} (default ${workflow.defaultCases} cases)`);
    console.log(`  ${workflow.description}`);
  }
}

function buildRunKey(workflowName) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  return `${workflowName}-${timestamp}`;
}

function createServices(runtimeConfig, logger) {
  return {
    agnet: new AgnetService({
      baseUrl: runtimeConfig.agnetBaseUrl,
      apiKey: runtimeConfig.agnetApiKey,
      requestTimeoutMs: runtimeConfig.requestTimeoutMs,
      dryRun: runtimeConfig.dryRun,
      logger,
    }),
    cis: new CisService({
      baseUrl: runtimeConfig.cisBaseUrl,
      apiKey: runtimeConfig.cisApiKey,
      requestTimeoutMs: runtimeConfig.requestTimeoutMs,
      dryRun: runtimeConfig.dryRun,
      logger,
    }),
    ods: new OdsService({
      baseUrl: runtimeConfig.odsBaseUrl,
      apiKey: runtimeConfig.odsApiKey,
      requestTimeoutMs: runtimeConfig.requestTimeoutMs,
      dryRun: runtimeConfig.dryRun,
      logger,
    }),
  };
}

function printConnectivityResult(check, response) {
  const statusText = response.ok ? "OK" : "FAILED";
  const detail = response.ok
    ? `status=${response.status}`
    : `status=${response.status || "n/a"} error=${response.errorCause || response.error || "unknown"}`;
  console.log(`- ${check}: ${statusText} (${detail})`);
}

async function runConnectivityVerification(runtimeConfig) {
  const runKey = `verify-live-${new Date().toISOString().replace(/[:.]/g, "-")}`;
  const logger = new Logger({
    runKey,
    logsDirectoryPath: runtimeConfig.logsDirectoryPath,
  });
  const services = createServices({
    ...runtimeConfig,
    dryRun: false,
  }, logger);

  const checks = [
    { name: "AgNet health", run: () => services.agnet.healthCheck() },
    { name: "AgNet vendors", run: () => services.agnet.listVendors() },
    { name: "CIS health", run: () => services.cis.healthCheck() },
    { name: "CIS pooled inventory", run: () => services.cis.getPooledInventory() },
    { name: "CIS vendor inventory", run: () => services.cis.getVendorInventory() },
    { name: "ODS health", run: () => services.ods.healthCheck() },
    { name: "ODS dashboard summary", run: () => services.ods.getDashboardSummary() },
  ];

  console.log("Live Connectivity Check");
  console.log("=======================");

  let failureCount = 0;

  for (const check of checks) {
    const response = await check.run();
    printConnectivityResult(check.name, response);
    if (!response.ok) {
      failureCount += 1;
    }
  }

  console.log("");
  console.log(`Checks passed: ${checks.length - failureCount}/${checks.length}`);
  if (failureCount > 0) {
    console.log("Live connectivity is not ready. Fix the failed endpoint(s) above and rerun.");
    process.exitCode = 1;
  }
}

async function main() {
  const parsedArgs = parseArgs(process.argv.slice(2));

  if (parsedArgs.help) {
    printHelp();
    return;
  }

  if (parsedArgs.list) {
    printWorkflowList();
    return;
  }

  if (parsedArgs.verifyLive) {
    const runtimeConfig = loadRuntimeConfig({
      dryRun: false,
      databaseFilePath: parsedArgs.databaseFilePath,
      logsDirectoryPath: parsedArgs.logsDirectoryPath,
      reportsDirectoryPath: parsedArgs.reportsDirectoryPath,
    });
    await runConnectivityVerification(runtimeConfig);
    return;
  }

  if (!parsedArgs.workflowName) {
    printHelp();
    process.exitCode = 1;
    return;
  }

  const workflowDefinition = getWorkflowDefinition(parsedArgs.workflowName);
  if (!workflowDefinition) {
    console.error(`Unknown workflow: ${parsedArgs.workflowName}`);
    printWorkflowList();
    process.exitCode = 1;
    return;
  }

  let database = null;
  try {
    const runtimeConfig = loadRuntimeConfig({
      dryRun: parsedArgs.dryRun,
      databaseFilePath: parsedArgs.databaseFilePath,
      logsDirectoryPath: parsedArgs.logsDirectoryPath,
      reportsDirectoryPath: parsedArgs.reportsDirectoryPath,
    });

    if (parsedArgs.requestTimeoutMs) {
      runtimeConfig.requestTimeoutMs = parsedArgs.requestTimeoutMs;
    }

    const caseCount = parsedArgs.caseCount || workflowDefinition.defaultCases;
    const runKey = buildRunKey(workflowDefinition.key);
    const logger = new Logger({
      runKey,
      logsDirectoryPath: runtimeConfig.logsDirectoryPath,
    });
    database = new Phase2Database(runtimeConfig.databaseFilePath);
    const services = createServices(runtimeConfig, logger);

    const workflow = createWorkflow({
      workflowDefinition,
      config: runtimeConfig,
      logger,
      services,
    });

    const runner = new TestRunner({
      config: runtimeConfig,
      database,
      logger,
      workflowDefinition,
      workflow: {
        runKey,
        runPreflight: workflow.runPreflight.bind(workflow),
        executeCase: workflow.executeCase.bind(workflow),
      },
    });

    logger.info("Starting Phase 2 run", {
      workflowName: workflowDefinition.key,
      caseCount,
      dryRun: runtimeConfig.dryRun,
      databaseFilePath: runtimeConfig.databaseFilePath,
    });

    const summary = await runner.run({ caseCount });
    logger.info("Phase 2 run completed", {
      status: summary.status,
      reportFilePath: summary.reportFilePath,
    });
  } finally {
    if (database) {
      database.close();
    }
  }
}

main().catch((error) => {
  console.error("Phase 2 run failed:");
  console.error(error);
  process.exitCode = 1;
});
