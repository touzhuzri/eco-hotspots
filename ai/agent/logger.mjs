import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

let installed = false;

/** 同时写控制台与 logs/ai.log；重复装配时只安装一次。 */
export function installConsoleLogger(root) {
  if (installed) return join(root, "logs", "ai.log");
  const logDir = join(root, "logs");
  const logFile = join(logDir, "ai.log");
  try {
    mkdirSync(logDir, { recursive: true });
  } catch (_) {}

  const rawLog = console.log.bind(console);
  const rawErr = console.error.bind(console);
  const tee = (level, args) => {
    try {
      appendFileSync(
        logFile,
        `[${new Date().toISOString()}] [${level}] ${args
          .map((x) => (typeof x === "string" ? x : String(x)))
          .join(" ")}\n`
      );
    } catch (_) {}
  };
  console.log = (...args) => {
    rawLog(...args);
    tee("info", args);
  };
  console.error = (...args) => {
    rawErr(...args);
    tee("error", args);
  };
  installed = true;
  return logFile;
}
