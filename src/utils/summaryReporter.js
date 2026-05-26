const fs = require("node:fs");
const path = require("node:path");

function buildSummaryMarkdown(summary) {
  return [
    "# Phase 2 Run Summary",
    "",
    `- Run Key: ${summary.runKey}`,
    `- Workflow: ${summary.workflowTitle}`,
    `- Mode: ${summary.dryRun ? "Dry run" : "Live integration"}`,
    `- Status: ${summary.status}`,
    `- Cases: ${summary.executedCaseCount}/${summary.targetCaseCount}`,
    `- Passed: ${summary.passedCaseCount}`,
    `- Failed: ${summary.failedCaseCount}`,
    `- Skipped: ${summary.skippedCaseCount}`,
    `- API Calls: ${summary.totalApiCallCount}`,
    `- Average Response Time (ms): ${summary.averageResponseTimeMs}`,
    `- Database: ${summary.databaseFilePath}`,
    `- Log File: ${summary.logFilePath}`,
    `- JSON Report: ${summary.reportFilePath || ""}`,
    `- Markdown Report: ${summary.reportMarkdownFilePath || ""}`,
    "",
  ].join("\n");
}

function printSummary(summary) {
  console.log("");
  console.log("Phase 2 Run Summary");
  console.log("===================");
  console.log(`Run Key: ${summary.runKey}`);
  console.log(`Workflow: ${summary.workflowTitle}`);
  console.log(`Mode: ${summary.dryRun ? "Dry run" : "Live integration"}`);
  console.log(`Status: ${summary.status}`);
  console.log(`Cases: ${summary.executedCaseCount}/${summary.targetCaseCount}`);
  console.log(`Passed: ${summary.passedCaseCount}`);
  console.log(`Failed: ${summary.failedCaseCount}`);
  console.log(`Skipped: ${summary.skippedCaseCount}`);
  console.log(`API Calls: ${summary.totalApiCallCount}`);
  console.log(`Average Response Time (ms): ${summary.averageResponseTimeMs}`);
  console.log(`Database: ${summary.databaseFilePath}`);
  console.log(`Log File: ${summary.logFilePath}`);
  console.log(`Report File: ${summary.reportFilePath}`);
  if (summary.reportMarkdownFilePath) {
    console.log(`Markdown Report: ${summary.reportMarkdownFilePath}`);
  }
}

function writeSummaryReport(summary, reportsDirectoryPath) {
  fs.mkdirSync(reportsDirectoryPath, { recursive: true });

  const jsonFilePath = path.join(reportsDirectoryPath, `${summary.runKey}.json`);
  const markdownFilePath = path.join(reportsDirectoryPath, `${summary.runKey}.md`);
  summary.reportFilePath = jsonFilePath;
  summary.reportMarkdownFilePath = markdownFilePath;
  fs.writeFileSync(jsonFilePath, JSON.stringify(summary, null, 2), "utf8");
  fs.writeFileSync(markdownFilePath, buildSummaryMarkdown(summary), "utf8");
  return {
    jsonFilePath,
    markdownFilePath,
  };
}

module.exports = {
  buildSummaryMarkdown,
  printSummary,
  writeSummaryReport,
};
