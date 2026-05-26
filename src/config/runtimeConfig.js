const fs = require("node:fs");
const path = require("node:path");

function parsePositiveInteger(value, fallbackValue) {
  const numericValue = Number.parseInt(value, 10);
  return Number.isInteger(numericValue) && numericValue > 0 ? numericValue : fallbackValue;
}

function parseBoolean(value, fallbackValue = false) {
  if (value === undefined || value === null || value === "") {
    return fallbackValue;
  }

  const normalized = String(value).trim().toLowerCase();
  if (["1", "true", "yes", "y"].includes(normalized)) {
    return true;
  }

  if (["0", "false", "no", "n"].includes(normalized)) {
    return false;
  }

  return fallbackValue;
}

function loadDotEnvFile(envFilePath) {
  if (!fs.existsSync(envFilePath)) {
    return {};
  }

  const parsed = {};
  const lines = fs.readFileSync(envFilePath, "utf8").split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    if (key && !(key in parsed)) {
      parsed[key] = value;
    }
  }

  return parsed;
}

function applyEnvFile(envValues) {
  for (const [key, value] of Object.entries(envValues)) {
    if (process.env[key] === undefined || process.env[key] === "") {
      process.env[key] = value;
    }
  }
}

function splitHierarchy(value, fallbackValue) {
  if (!value) {
    return fallbackValue;
  }

  return value
    .split(">")
    .map((segment) => segment.trim())
    .filter(Boolean);
}

function loadRuntimeConfig(options = {}) {
  const repoRoot = path.resolve(__dirname, "../..");
  const databaseFilePath = options.databaseFilePath || path.join(repoRoot, "phase2-results.sqlite");
  const envFilePath = options.envFilePath || path.join(repoRoot, ".env");
  applyEnvFile(loadDotEnvFile(envFilePath));
  const dryRun =
    options.dryRun !== undefined ? Boolean(options.dryRun) : parseBoolean(process.env.PHASE2_DRY_RUN, true);

  return {
    repoRoot,
    dryRun,
    requestTimeoutMs: parsePositiveInteger(process.env.REQUEST_TIMEOUT_MS, 30000),
    caseDelayMs: parsePositiveInteger(process.env.TEST_CASE_DELAY_MS, 0),
    databaseFilePath,
    logsDirectoryPath: options.logsDirectoryPath || path.join(repoRoot, "logs"),
    reportsDirectoryPath: options.reportsDirectoryPath || path.join(repoRoot, "reports"),
    agnetBaseUrl: process.env.AGNET_BASE_URL || "http://146.190.243.241:8301/api/v1",
    cisBaseUrl: process.env.CIS_BASE_URL || "http://138.197.144.135:8201/api/v1",
    odsBaseUrl: process.env.ODS_BASE_URL || "http://178.128.226.23:8001/api/v1",
    agnetApiKey: process.env.AGNET_API_KEY || "PASTE_AGNET_KEY_HERE",
    cisApiKey: process.env.CIS_API_KEY || "PASTE_CIS_KEY_HERE",
    odsApiKey: process.env.ODS_API_KEY || "PASTE_ODS_KEY_HERE",
    fixture: {
      vendorId: process.env.VENDOR_ID || "HEARTHSTONE-HARVEST-FARMS",
      productId: process.env.PRODUCT_ID || "PROD-CARROTS",
      productName: process.env.PRODUCT_NAME || "Carrots",
      unit: process.env.PRODUCT_UNIT || "kg",
      hierarchy: splitHierarchy(process.env.PRODUCT_HIERARCHY, ["Produce", "RootVegetables", "Carrots"]),
      baseWarehouseOrderPrefix: process.env.WAREHOUSE_ORDER_PREFIX || "WH-PHASE2-WATERLOO",
      defaultDestination: {
        addressLine1: process.env.ODS_ADDRESS_LINE1 || "200 University Ave W",
        city: process.env.ODS_CITY || "Waterloo",
        province: process.env.ODS_PROVINCE || "ON",
        postalCode: process.env.ODS_POSTAL_CODE || "N2L3G1",
      },
    },
  };
}

module.exports = {
  applyEnvFile,
  loadDotEnvFile,
  loadRuntimeConfig,
  parseBoolean,
  parsePositiveInteger,
};
