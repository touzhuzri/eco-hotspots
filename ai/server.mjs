/**
 * 智能体 harness 服务入口（薄入口）
 *
 * 组合根在 agent/runtime.mjs，路由在 agent/http.mjs，
 * 通用内核在 core/，工具包在 tools/，服务商在 llm/，工作区服务在 data/workspace.mjs。
 * 旧单体备份在 scratch/backup-agent-dsh/ 与 scratch/backup-harness/。
 */
import { createServer } from "node:http";
import { createRuntime } from "./agent/runtime.mjs";
import { createRequestHandler } from "./agent/http.mjs";

const runtime = await createRuntime();
const { configStore, workspace, jobs } = runtime;

const PORT = Number(process.env.AI_PORT || 8790);
const HOST = process.env.AI_HOST || "127.0.0.1";

const server = createServer(createRequestHandler(runtime));

server.listen(PORT, HOST, () => {
  console.log(`[agent] listening http://${HOST}:${PORT}`);
  console.log(
    `[agent] provider=${configStore.provider} model=${configStore.model || "(none)"} key=${
      configStore.apiKey ? "set" : "missing"
    } maxToolRounds=${runtime.maxToolRounds} permissionPreset=${runtime.permissionPreset} workspace=${workspace.root} tools=${runtime.registry
      .getAll()
      .map((t) => t.name)
      .join(",")}`
  );
});

function shutdown(sig) {
  console.log(`[agent] ${sig}, closing`);
  jobs?.stop?.();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
