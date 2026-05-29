const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { loadRuntimeConfig } = require("../config/runtimeConfig");

const repoRoot = path.resolve(__dirname, "../..");
const runtimeConfig = loadRuntimeConfig({ envFilePath: path.join(repoRoot, ".env") });

const state = {
  currentRun: null,
  runHistory: [],
  dashboardResetCount: 0,
};

function readJsonFile(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

function listReports() {
  const reportsDir = path.join(repoRoot, "reports");
  if (!fs.existsSync(reportsDir)) {
    return [];
  }

  return fs
    .readdirSync(reportsDir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => {
      const filePath = path.join(reportsDir, file);
      const stat = fs.statSync(filePath);
      const report = readJsonFile(filePath);
      return {
        fileName: file,
        filePath,
        lastWriteTime: stat.mtime.toISOString(),
        report,
      };
    })
    .sort((a, b) => new Date(b.lastWriteTime) - new Date(a.lastWriteTime));
}

function getLatestReport() {
  return listReports()[0] || null;
}

function buildRunCommand(workflowName, caseCount, dryRun) {
  const args = [path.join(repoRoot, "src", "index.js"), workflowName, `--cases=${caseCount}`];
  args.push(dryRun ? "--dry-run" : "--live");
  return args;
}

function createRunRecord({ workflowName, caseCount, dryRun }) {
  return {
    id: `run-${Date.now()}`,
    workflowName,
    caseCount,
    dryRun,
    status: "starting",
    startedAt: new Date().toISOString(),
    finishedAt: null,
    exitCode: null,
    output: [],
    latestSummary: null,
  };
}

function appendOutput(run, streamName, chunk) {
  const text = String(chunk || "").replace(/\r/g, "");
  for (const line of text.split("\n")) {
    const trimmed = line.trimEnd();
    if (!trimmed) {
      continue;
    }

    run.output.push({
      at: new Date().toISOString(),
      stream: streamName,
      line: trimmed,
    });
  }

  if (run.output.length > 500) {
    run.output = run.output.slice(run.output.length - 500);
  }
}

function finalizeRun(run, exitCode) {
  run.exitCode = exitCode;
  run.finishedAt = new Date().toISOString();
  run.status = exitCode === 0 ? "completed" : "failed";

  const latestReport = getLatestReport();
  if (latestReport && latestReport.report) {
    run.latestSummary = {
      workflowName: latestReport.report.workflowName,
      workflowTitle: latestReport.report.workflowTitle,
      status: latestReport.report.status,
      targetCaseCount: latestReport.report.targetCaseCount,
      executedCaseCount: latestReport.report.executedCaseCount,
      passedCaseCount: latestReport.report.passedCaseCount,
      failedCaseCount: latestReport.report.failedCaseCount,
      reportFilePath: latestReport.report.reportFilePath,
      reportMarkdownFilePath: latestReport.report.reportMarkdownFilePath,
      logFilePath: latestReport.report.logFilePath,
      databaseFilePath: latestReport.report.databaseFilePath,
    };
  }
}

function launchWorkflow({ workflowName, caseCount, dryRun }) {
  if (state.currentRun && state.currentRun.status === "running") {
    throw new Error("A run is already in progress.");
  }

  const run = createRunRecord({ workflowName, caseCount, dryRun });
  state.currentRun = run;
  state.runHistory.unshift(run);

  const child = spawn(process.execPath, buildRunCommand(workflowName, caseCount, dryRun), {
    cwd: repoRoot,
    shell: false,
    windowsHide: true,
  });

  child.stdout.on("data", (chunk) => appendOutput(run, "stdout", chunk));
  child.stderr.on("data", (chunk) => appendOutput(run, "stderr", chunk));
  child.on("error", (error) => {
    appendOutput(run, "stderr", `Process error: ${error.message}`);
    finalizeRun(run, 1);
  });
  child.on("close", (code) => {
    finalizeRun(run, code || 0);
  });

  run.status = "running";
  run.pid = child.pid;
  return run;
}

function resetDashboard() {
  state.currentRun = null;
  state.dashboardResetCount += 1;
}

function json(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(payload, null, 2));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function pageHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Phase 3 Admin UI</title>
  <style>
    :root {
      --bg: #ffffff;
      --panel: #ffffff;
      --panel-2: #f4f4f4;
      --line: #cfcfcf;
      --text: #111111;
      --muted: #555555;
      --shadow: none;
      --radius: 0;
      font-family: Arial, Helvetica, sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      color: var(--text);
      background: var(--bg);
    }
    .wrap { max-width: 1100px; margin: 0 auto; padding: 20px; }
    .hero, .layout, .controls, .stats {
      display: grid;
      gap: 12px;
    }
    .hero { grid-template-columns: 1fr; margin-bottom: 16px; }
    .card, .panel, .mini, .stat {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
    }
    .hero-main, .panel, .mini, .stat { padding: 14px; }
    .project-banner {
      display: block;
      width: 100%;
      margin-bottom: 14px;
      padding: 12px 14px;
      border: 2px solid var(--text);
      background: #f4f4f4;
      color: var(--text);
      font-size: 14px;
      font-weight: 800;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      text-align: center;
    }
    .eyebrow {
      display: block;
      margin-bottom: 8px;
      color: var(--muted);
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    h1 {
      margin: 0 0 10px;
      font-size: 28px;
      line-height: 1.1;
      font-weight: 700;
    }
    .lede { margin: 0 0 14px; color: var(--muted); line-height: 1.5; max-width: 80ch; }
    .pill-row { display: flex; flex-wrap: wrap; gap: 8px; }
    .pill {
      padding: 6px 10px;
      background: #fff;
      border: 1px solid var(--line);
      border-radius: 0;
      font-size: 12px;
    }
    .side { display: grid; gap: 12px; }
    .mini h2, .panel h2 { margin: 0 0 8px; font-size: 18px; }
    .mini p, .panel p { margin: 0; color: var(--muted); line-height: 1.5; }
    .layout { grid-template-columns: 1.2fr 0.8fr; margin-top: 16px; }
    .controls {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      align-items: end;
    }
    label {
      display: block;
      margin-bottom: 6px;
      color: var(--muted);
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    input, select, button, textarea {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid var(--line);
      border-radius: 0;
      background: #ffffff;
      color: var(--text);
      font: inherit;
    }
    button {
      cursor: pointer;
      font-weight: 600;
      background: #ffffff;
    }
    button.secondary { background: #f4f4f4; }
    button:disabled { opacity: 0.45; cursor: not-allowed; }
    .stats { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .stat { background: var(--panel-2); }
    .stat .label { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; }
    .stat .value { font-size: 24px; font-weight: 700; margin-top: 6px; }
    .layout { grid-template-columns: 1.2fr 0.8fr; margin-top: 16px; }
    .table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 12px;
    }
    .table th, .table td {
      text-align: left;
      padding: 10px 8px;
      border-bottom: 1px solid var(--line);
      vertical-align: top;
    }
    .table th { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; }
    .badge {
      display: inline-flex;
      align-items: center;
      padding: 4px 8px;
      border: 1px solid var(--line);
      border-radius: 0;
      background: #ffffff;
      color: var(--text);
      font-size: 12px;
      font-weight: 600;
    }
    .badge.ok, .badge.warn, .badge.bad { color: var(--text); }
    .output {
      height: 360px;
      overflow: auto;
      background: #ffffff;
      border: 1px solid var(--line);
      border-radius: 0;
      padding: 12px;
      font-family: Consolas, Monaco, monospace;
      font-size: 13px;
      line-height: 1.5;
      white-space: pre-wrap;
    }
    .muted { color: var(--muted); }
    .footer {
      margin-top: 16px;
      color: var(--muted);
      font-size: 13px;
    }
    @media (max-width: 1100px) {
      .layout, .controls, .stats { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
    <div class="wrap">
      <section class="hero">
        <div class="card hero-main">
          <div class="project-banner">INC PROJECT - CREATED BY NISCHEY (11398123)</div>
          <div class="eyebrow">Phase 3</div>
          <h1>Admin UI for test runs</h1>
          <p class="lede">Launch runs from the browser, reset the display, and inspect the latest summaries. The dashboard uses the same Phase 2 engine that writes SQLite evidence and Markdown/JSON reports.</p>
        <div class="pill-row">
          <div class="pill">AgNet -> CIS</div>
          <div class="pill">CIS -> ODS</div>
          <div class="pill">Full network</div>
          <div class="pill">SQLite history</div>
        </div>
      </div>
      <div class="side">
        <div class="mini">
          <h2>Current Status</h2>
          <p id="current-status">Idle</p>
        </div>
        <div class="mini">
          <h2>Repository</h2>
          <p>Branch: <span class="muted">phase2-delivery</span></p>
          <p>Reports and evidence are stored in <span class="muted">reports/</span> and <span class="muted">logs/</span>.</p>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2>Launch Controls</h2>
      <p>Choose a workflow, case count, and mode. Dry-run is safest for demo use. Live mode will try the configured third-party endpoints.</p>
      <div class="controls">
        <div>
          <label for="workflow">Workflow</label>
          <select id="workflow">
            <option value="agnet-cis">AgNet <-> CIS</option>
            <option value="cis-ods">CIS <-> ODS</option>
            <option value="full-network">Full Network</option>
          </select>
        </div>
        <div>
          <label for="cases">Cases</label>
          <input id="cases" type="number" min="1" max="500" value="120">
        </div>
        <div>
          <label for="mode">Mode</label>
          <select id="mode">
            <option value="dry">Dry Run</option>
            <option value="live">Live</option>
          </select>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button id="launch">Launch Run</button>
          <button id="reset" class="secondary">Reset Dashboard</button>
        </div>
      </div>
      <div class="stats">
        <div class="stat"><div class="label">Latest Runs</div><div class="value" id="stat-runs">0</div></div>
        <div class="stat"><div class="label">Latest Passed</div><div class="value" id="stat-passed">0</div></div>
        <div class="stat"><div class="label">Latest Failed</div><div class="value" id="stat-failed">0</div></div>
        <div class="stat"><div class="label">Dashboard Resets</div><div class="value" id="stat-resets">0</div></div>
      </div>
    </section>

    <section class="layout">
      <div class="panel">
        <h2>Recent Reports</h2>
        <p>These come directly from the latest JSON summaries generated by the Phase 2 engine.</p>
        <table class="table">
          <thead>
            <tr>
              <th>Run</th>
              <th>Status</th>
              <th>Cases</th>
              <th>Passed / Failed</th>
            </tr>
          </thead>
          <tbody id="reports-body"></tbody>
        </table>
      </div>
      <div class="panel">
        <h2>Live Output</h2>
        <p>Output updates while a run is active. Use this for screenshots and quick review.</p>
        <div id="output" class="output"></div>
      </div>
    </section>

    <section class="footer">
      This UI is a thin layer on top of the Phase 2 engine. It does not replace the CLI; it exposes it through a browser for the TA/admin workflow.
    </section>
  </div>

  <script>
    const state = {
      currentRun: null,
      reports: [],
    };

    const els = {
      status: document.getElementById("current-status"),
      workflow: document.getElementById("workflow"),
      cases: document.getElementById("cases"),
      mode: document.getElementById("mode"),
      launch: document.getElementById("launch"),
      reset: document.getElementById("reset"),
      reportsBody: document.getElementById("reports-body"),
      output: document.getElementById("output"),
      statRuns: document.getElementById("stat-runs"),
      statPassed: document.getElementById("stat-passed"),
      statFailed: document.getElementById("stat-failed"),
      statResets: document.getElementById("stat-resets"),
    };

    function badgeClass(status) {
      if (status === "completed") return "ok";
      if (status === "completed_with_failures") return "warn";
      return "bad";
    }

    function formatSummary(summary) {
      if (!summary) return "No completed run selected yet.";
      return \`\${summary.workflowTitle} - \${summary.status} - \${summary.passedCaseCount}/\${summary.executedCaseCount} passed\`;
    }

    function renderOutput() {
      if (!state.currentRun) {
        els.output.textContent = "No run in progress.";
        return;
      }

      const lines = [];
      lines.push(\`Run: \${state.currentRun.workflowName} (\${state.currentRun.dryRun ? "dry" : "live"})\`);
      lines.push(\`Status: \${state.currentRun.status}\`);
      lines.push("");
      for (const entry of state.currentRun.output) {
        lines.push(\`[\${entry.stream}] \${entry.line}\`);
      }
      if (state.currentRun.latestSummary) {
        lines.push("");
        lines.push("Latest summary:");
        lines.push(formatSummary(state.currentRun.latestSummary));
      }
      els.output.textContent = lines.join("\\n");
    }

    function renderReports() {
      els.reportsBody.innerHTML = "";
      for (const report of state.reports) {
        const summary = report.report || {};
        const row = document.createElement("tr");
        row.innerHTML = \`
          <td>
            <div><strong>\${summary.workflowName || report.fileName}</strong></div>
            <div class="muted">\${report.lastWriteTime}</div>
          </td>
          <td><span class="badge \${badgeClass(summary.status)}">\${summary.status || "unknown"}</span></td>
          <td>\${summary.executedCaseCount || 0} / \${summary.targetCaseCount || 0}</td>
          <td>\${summary.passedCaseCount || 0} / \${summary.failedCaseCount || 0}</td>
        \`;
        els.reportsBody.appendChild(row);
      }

      els.statRuns.textContent = String(state.reports.length);
      const latest = state.reports[0]?.report || {};
      els.statPassed.textContent = String(latest.passedCaseCount || 0);
      els.statFailed.textContent = String(latest.failedCaseCount || 0);
    }

    async function refresh() {
      const response = await fetch("/api/dashboard");
      const data = await response.json();
      state.currentRun = data.currentRun;
      state.reports = data.reports;
      els.statResets.textContent = String(data.dashboardResetCount || 0);
      els.status.textContent = data.currentRun
        ? \`\${data.currentRun.status} - \${data.currentRun.workflowName}\`
        : "Idle";
      renderReports();
      renderOutput();
      els.launch.disabled = Boolean(data.currentRun && data.currentRun.status === "running");
    }

    async function launchRun() {
      els.launch.disabled = true;
      await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workflowName: els.workflow.value,
          caseCount: Number(els.cases.value),
          dryRun: els.mode.value === "dry",
        }),
      });
      await refresh();
    }

    async function resetDashboard() {
      await fetch("/api/reset", { method: "POST" });
      await refresh();
    }

    els.launch.addEventListener("click", launchRun);
    els.reset.addEventListener("click", resetDashboard);
    refresh();
    setInterval(refresh, 2000);
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");

  if (req.method === "GET" && url.pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(pageHtml());
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/dashboard") {
    json(res, 200, {
      reports: listReports().slice(0, 12),
      currentRun: state.currentRun,
      dashboardResetCount: state.dashboardResetCount,
    });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/run") {
    try {
      const body = await readBody(req);
      const workflowName = body.workflowName || "agnet-cis";
      const caseCount = Number(body.caseCount || 120);
      const dryRun = body.dryRun !== undefined ? Boolean(body.dryRun) : true;
      const run = launchWorkflow({ workflowName, caseCount, dryRun });
      json(res, 202, { ok: true, run });
    } catch (error) {
      json(res, 400, { ok: false, error: error.message });
    }
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/reset") {
    resetDashboard();
    json(res, 200, { ok: true, dashboardResetCount: state.dashboardResetCount });
    return;
  }

  json(res, 404, { ok: false, error: "Not found" });
});

const port = Number.parseInt(process.env.PHASE3_PORT || "5050", 10);
const host = process.env.PHASE3_HOST || "127.0.0.1";
server.listen(port, host, () => {
  console.log(`Phase 3 admin dashboard running at http://${host}:${port}`);
  console.log(`Repo root: ${repoRoot}`);
  console.log(`Default mode: dry-run`);
  console.log(`Live mode is available from the browser controls when the hosted endpoints are ready.`);
});
