type Level = "debug" | "info" | "warn" | "error";
const order: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

const SECRET_KEY = /pass(word)?|secret|token|api[-_]?key|authorization|cookie|totp|database_url/i;
const URL_CREDENTIALS = /(\/\/[^:/\s]+):([^@/\s]+)@/g;
export const MASK = "***";

/** Recursively masks secret-looking keys and credentials embedded in URLs. */
export function redact(value: unknown, depth = 0): unknown {
  if (depth > 8) return "[depth]";
  if (typeof value === "string") return value.replace(URL_CREDENTIALS, `$1:${MASK}@`);
  if (value instanceof Error) {
    return { name: value.name, message: redact(value.message, depth + 1), stack: value.stack };
  }
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      out[key] = SECRET_KEY.test(key) ? MASK : redact(val, depth + 1);
    }
    return out;
  }
  return value;
}

function currentLevel(): Level {
  const level = process.env.LOG_LEVEL;
  return level === "debug" || level === "warn" || level === "error" ? level : "info";
}

function write(level: Level, msg: string, context?: Record<string, unknown>): void {
  if (order[level] < order[currentLevel()]) return;
  const line = JSON.stringify({
    time: new Date().toISOString(),
    level,
    msg: redact(msg),
    ...(context ? { context: redact(context) } : {}),
  });
  if (level === "error" || level === "warn") console.error(line);
  else console.log(line);
}

export const logger = {
  debug: (msg: string, context?: Record<string, unknown>) => write("debug", msg, context),
  info: (msg: string, context?: Record<string, unknown>) => write("info", msg, context),
  warn: (msg: string, context?: Record<string, unknown>) => write("warn", msg, context),
  error: (msg: string, context?: Record<string, unknown>) => write("error", msg, context),
};
