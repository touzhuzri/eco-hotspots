/**
 * 上下文投影与压缩（harness 通用层）——转发至 context-budget.mjs（P0-3 分层实现）。
 * 保留旧导出签名，兼容既有调用方（agent-loop / run-chat）。
 */
export {
  projectHistory,
  compactToolResult,
  compactMessages,
  estimateTokens,
  estimateMessagesTokens,
  governContext,
  buildWorkingSet,
  summarizeHistory,
  DEFAULT_TOKEN_BUDGET,
  DEFAULT_RECENT_MESSAGES,
} from "./context-budget.mjs";
