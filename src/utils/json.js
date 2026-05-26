function safeJsonStringify(value) {
  if (value === undefined || value === null) {
    return null;
  }

  try {
    return JSON.stringify(value);
  } catch (error) {
    return JSON.stringify({
      serializationError: error.message,
    });
  }
}

function tryParseJson(text) {
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
}

module.exports = {
  safeJsonStringify,
  tryParseJson,
};
