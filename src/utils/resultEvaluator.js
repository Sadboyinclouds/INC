function isSuccessStatus(statusCode) {
  return Number.isInteger(statusCode) && statusCode >= 200 && statusCode < 300;
}

function isClientErrorStatus(statusCode) {
  return Number.isInteger(statusCode) && statusCode >= 400 && statusCode < 500;
}

function isServerErrorStatus(statusCode) {
  return Number.isInteger(statusCode) && statusCode >= 500;
}

function evaluateExpectation(result, expectation) {
  if (expectation === "success") {
    return isSuccessStatus(result.status);
  }

  if (expectation === "client-error") {
    return isClientErrorStatus(result.status);
  }

  if (expectation === "server-error") {
    return isServerErrorStatus(result.status);
  }

  if (expectation === "any-response") {
    return Number.isInteger(result.status);
  }

  if (expectation === "network-error") {
    return Boolean(result.error) && !Number.isInteger(result.status);
  }

  return false;
}

function createSkippedStep({
  stepName,
  systemName,
  method,
  endpoint,
  assertionMessage,
  requestPayload = null,
}) {
  return {
    stepName,
    systemName,
    method,
    endpoint,
    requestPayload,
    status: null,
    responseHeaders: null,
    responseBody: null,
    responseTimeMs: 0,
    startedAt: new Date().toISOString(),
    finishedAt: new Date().toISOString(),
    outcome: "skipped",
    assertionMessage,
    errorMessage: null,
  };
}

function buildStepResult({
  stepName,
  systemName,
  method,
  endpoint,
  requestPayload,
  expectedOutcome,
  response,
  successMessage,
  failureMessage,
}) {
  const passed = evaluateExpectation(response, expectedOutcome);
  const hasNetworkError = Boolean(response.error) && !Number.isInteger(response.status);
  const outcome = passed ? "passed" : hasNetworkError ? "error" : "failed";
  let derivedErrorMessage = response.error;

  if (!passed && Number.isInteger(response.status) && response.status >= 400) {
    if (response.body && typeof response.body === "object") {
      if (response.body.error && typeof response.body.error === "object") {
        const errorCode = response.body.error.code ? `${response.body.error.code}: ` : "";
        const errorMessage = response.body.error.message || JSON.stringify(response.body.error);
        derivedErrorMessage = `HTTP ${response.status} ${errorCode}${errorMessage}`;
      } else {
        derivedErrorMessage = `HTTP ${response.status} ${JSON.stringify(response.body)}`;
      }
    } else if (typeof response.body === "string" && response.body.trim()) {
      derivedErrorMessage = `HTTP ${response.status} ${response.body.trim()}`;
    } else {
      derivedErrorMessage = `HTTP ${response.status}`;
    }
  }

  if (response.errorCause) {
    derivedErrorMessage = derivedErrorMessage ? `${derivedErrorMessage} (${response.errorCause})` : response.errorCause;
  }

  return {
    stepName,
    systemName,
    method,
    endpoint,
    requestPayload,
    status: response.status,
    responseHeaders: response.headers,
    responseBody: response.body,
    responseTimeMs: response.durationMs,
    startedAt: response.startedAt,
    finishedAt: response.finishedAt,
    outcome,
    assertionMessage: passed ? successMessage : failureMessage,
    errorMessage: derivedErrorMessage,
  };
}

module.exports = {
  buildStepResult,
  createSkippedStep,
  evaluateExpectation,
  isClientErrorStatus,
  isServerErrorStatus,
  isSuccessStatus,
};
