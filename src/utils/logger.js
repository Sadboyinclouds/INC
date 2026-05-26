const fs = require("node:fs");
const path = require("node:path");

class Logger {
  constructor({ runKey, logsDirectoryPath }) {
    this.runKey = runKey;
    this.logsDirectoryPath = logsDirectoryPath;

    fs.mkdirSync(logsDirectoryPath, { recursive: true });
    this.logFilePath = path.join(logsDirectoryPath, `${runKey}.log`);
  }

  write(level, message, context) {
    const timestamp = new Date().toISOString();
    const contextText = context ? ` ${JSON.stringify(context)}` : "";
    const line = `[${timestamp}] [${level}] ${message}${contextText}`;

    console.log(line);
    fs.appendFileSync(this.logFilePath, `${line}\n`, "utf8");
  }

  info(message, context) {
    this.write("INFO", message, context);
  }

  warn(message, context) {
    this.write("WARN", message, context);
  }

  error(message, context) {
    this.write("ERROR", message, context);
  }
}

module.exports = {
  Logger,
};
