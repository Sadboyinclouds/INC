const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const { performance } = require("node:perf_hooks");
const { tryParseJson } = require("../utils/json");

const execFileAsync = promisify(execFile);

function isPlaceholderApiKey(apiKey) {
  if (!apiKey) {
    return true;
  }

  const normalized = String(apiKey).trim();
  return normalized.startsWith("PASTE_") || normalized.startsWith("REPLACE_") || normalized.startsWith("[REDACTED]");
}

class BaseApiService {
  constructor({ systemName, baseUrl, apiKey, requestTimeoutMs, dryRun, logger }) {
    this.systemName = systemName;
    this.baseUrl = baseUrl;
    this.apiKey = apiKey;
    this.requestTimeoutMs = requestTimeoutMs;
    this.dryRun = dryRun;
    this.logger = logger;
    this.retryAttempts = 3;
    this.retryDelayMs = 250;
  }

  buildSyntheticResponse({ method, path, status, body, errorMessage = null }) {
    const startedAt = new Date().toISOString();
    const finishedAt = new Date().toISOString();

    return {
      ok: Number.isInteger(status) && status >= 200 && status < 300,
      status,
      body,
      error: errorMessage,
      headers: {
        "content-type": "application/json",
        "x-dry-run": "true",
      },
      durationMs: 1,
      startedAt,
      finishedAt,
      request: {
        method,
        url: `${this.baseUrl}${path}`,
      },
    };
  }

  shouldUseCurlFallback(error) {
    const cause = error?.cause?.code || error?.cause?.message || error?.code || "";
    return ["EACCES", "EPERM", "ENETUNREACH", "EHOSTUNREACH"].includes(String(cause));
  }

  isRetriableTransportError(error) {
    const cause = error?.cause?.code || error?.cause?.message || error?.code || "";
    return [
      "EACCES",
      "EPERM",
      "ENETUNREACH",
      "EHOSTUNREACH",
      "ETIMEDOUT",
      "ECONNRESET",
      "EAI_AGAIN",
    ].includes(String(cause));
  }

  isRetriableHttpStatus(status) {
    return [408, 425, 429, 500, 502, 503, 504].includes(status);
  }

  async sleep(ms) {
    return new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  }

  buildFailureContext({ method, url, status, errorMessage, errorCause }) {
    const parts = [`${this.systemName} ${method} ${url} failed`];

    if (Number.isInteger(status)) {
      parts.push(`status=${status}`);
    }

    if (errorMessage) {
      parts.push(`error=${errorMessage}`);
    }

    if (errorCause) {
      parts.push(`cause=${errorCause}`);
    }

    return parts.join(" | ");
  }

  parseCurlHeaders(headersText) {
    const headers = {};
    const lines = String(headersText || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    for (const line of lines) {
      if (line.startsWith("HTTP/")) {
        continue;
      }

      const separatorIndex = line.indexOf(":");
      if (separatorIndex === -1) {
        continue;
      }

      const key = line.slice(0, separatorIndex).trim().toLowerCase();
      const value = line.slice(separatorIndex + 1).trim();
      headers[key] = value;
    }

    return headers;
  }

  async requestViaCurl({ method, path: requestPath, body, headers = {} }) {
    const curlCommand = process.platform === "win32" ? "curl.exe" : "curl";
    const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "phase2-"));
    const bodyFilePath = path.join(tempDirectory, "body.txt");
    const headersFilePath = path.join(tempDirectory, "headers.txt");
    const requestHeaders = {
      ...headers,
    };

    if (this.apiKey) {
      requestHeaders["X-API-Key"] = this.apiKey;
    }

    const curlArgs = ["-sS", "-X", method];

    for (const [key, value] of Object.entries(requestHeaders)) {
      curlArgs.push("-H", `${key}: ${value}`);
    }

    if (body !== undefined && body !== null) {
      curlArgs.push("-H", "Content-Type: application/json");
      curlArgs.push("-d", JSON.stringify(body));
    }

    curlArgs.push("-o", bodyFilePath);
    curlArgs.push("-D", headersFilePath);
    curlArgs.push("-w", "%{http_code}");
    curlArgs.push(`${this.baseUrl}${requestPath}`);

    const startedAt = new Date().toISOString();
    const requestStartedAt = performance.now();

    try {
      const result = await execFileAsync(curlCommand, curlArgs, {
        timeout: this.requestTimeoutMs,
        windowsHide: true,
      });

      const status = Number.parseInt(String(result.stdout).trim(), 10);
      const rawBody = fs.existsSync(bodyFilePath) ? fs.readFileSync(bodyFilePath, "utf8") : "";
      const parsedBody = tryParseJson(rawBody);
      const headersText = fs.existsSync(headersFilePath) ? fs.readFileSync(headersFilePath, "utf8") : "";
      const finishedAt = new Date().toISOString();
      const durationMs = Math.round(performance.now() - requestStartedAt);

      return {
        ok: Number.isInteger(status) ? status >= 200 && status < 300 : false,
        status: Number.isInteger(status) ? status : null,
        body: parsedBody !== null ? parsedBody : rawBody || null,
        error: null,
        errorCause: null,
        headers: this.parseCurlHeaders(headersText),
        durationMs,
        startedAt,
        finishedAt,
        request: {
          method,
          url: `${this.baseUrl}${requestPath}`,
        },
      };
    } catch (error) {
      const finishedAt = new Date().toISOString();
      const durationMs = Math.round(performance.now() - requestStartedAt);
      const stderrText = error?.stderr ? String(error.stderr).trim() : null;

      return {
        ok: false,
        status: null,
        body: null,
        error: error.message,
        errorCause: stderrText || error.code || null,
        headers: null,
        durationMs,
        startedAt,
        finishedAt,
        request: {
          method,
          url: `${this.baseUrl}${requestPath}`,
        },
      };
    } finally {
      try {
        fs.rmSync(tempDirectory, { recursive: true, force: true });
      } catch (cleanupError) {
        void cleanupError;
      }
    }
  }

  async executeSingleRequest({ method, path: requestPath, body, headers }) {
    const requestUrl = `${this.baseUrl}${requestPath}`;

    try {
      const response = await fetch(requestUrl, {
        method,
        headers,
        body: body !== undefined && body !== null ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(this.requestTimeoutMs),
      });

      const rawBody = await response.text();
      const parsedBody = tryParseJson(rawBody);
      const finishedAt = new Date().toISOString();

      return {
        ok: response.ok,
        status: response.status,
        body: parsedBody !== null ? parsedBody : rawBody || null,
        error: null,
        errorCause: null,
        headers: Object.fromEntries(response.headers.entries()),
        durationMs: 0,
        startedAt: finishedAt,
        finishedAt,
        request: {
          method,
          url: requestUrl,
        },
      };
    } catch (error) {
      if (!this.dryRun && this.shouldUseCurlFallback(error)) {
        return this.requestViaCurl({ method, path: requestPath, body, headers });
      }

      return {
        ok: false,
        status: null,
        body: null,
        error: error.message,
        errorCause: error.cause ? (error.cause.code || error.cause.message || String(error.cause)) : null,
        headers: null,
        durationMs: 0,
        startedAt: new Date().toISOString(),
        finishedAt: new Date().toISOString(),
        request: {
          method,
          url: requestUrl,
        },
      };
    }
  }

  async request({ method, path, body, headers = {} }) {
    const requestUrl = `${this.baseUrl}${path}`;
    const requestHeaders = {
      ...headers,
    };

    if (this.apiKey) {
      requestHeaders["X-API-Key"] = this.apiKey;
    }

    if (body !== undefined && body !== null) {
      requestHeaders["Content-Type"] = "application/json";
    }

    if (isPlaceholderApiKey(this.apiKey) && !this.dryRun) {
      this.logger.warn(`${this.systemName} API key looks like a placeholder. Live calls may return 401.`, {
        systemName: this.systemName,
        endpoint: requestUrl,
      });
    }

    let lastResponse = null;

    for (let attempt = 1; attempt <= this.retryAttempts; attempt += 1) {
      const requestStartedAt = performance.now();
      const startedAt = new Date().toISOString();
      const response = await this.executeSingleRequest({
        method,
        path,
        body,
        headers: requestHeaders,
      });
      const finishedAt = new Date().toISOString();
      response.startedAt = startedAt;
      response.finishedAt = finishedAt;
      response.durationMs = Math.round(performance.now() - requestStartedAt);
      lastResponse = response;

      if (response.ok) {
        return response;
      }

      const retriable = response.error || (Number.isInteger(response.status) && this.isRetriableHttpStatus(response.status));
      const finalAttempt = attempt >= this.retryAttempts;

      if (retriable && !finalAttempt) {
        this.logger.warn(
          `${this.systemName} ${method} ${requestUrl} failed on attempt ${attempt}; retrying.`,
          {
            systemName: this.systemName,
            endpoint: requestUrl,
            attempt,
            status: response.status,
            error: response.error,
            errorCause: response.errorCause,
          }
        );
        await this.sleep(this.retryDelayMs * attempt);
        continue;
      }

      const failureContext = this.buildFailureContext({
        method,
        url: requestUrl,
        status: response.status,
        errorMessage: response.error,
        errorCause: response.errorCause,
      });
      this.logger.error(failureContext, {
        systemName: this.systemName,
        endpoint: requestUrl,
        status: response.status,
        error: response.error,
        errorCause: response.errorCause,
        attempt,
      });
      return response;
    }

    return lastResponse;
  }
}

module.exports = {
  BaseApiService,
  isPlaceholderApiKey,
};
