export const deepSeekModels = ["deepseek-flash", "deepseek-v4-pro"];
export const deepSeekEfforts = ["none", "low", "high", "max", "default"] as const;
export type DeepSeekEffort = typeof deepSeekEfforts[number];

// The provider editor also calls this while a URL is partially entered.
export function isOfficialDeepSeek(base: string): boolean {
  try {
    const u = new URL(base);
    return u.origin === "https://api.deepseek.com" && /^\/(v1\/?)?$/.test(u.pathname) &&
      !u.username && !u.password && !u.search && !u.hash;
  } catch {
    return false;
  }
}

export function chatOptions(base: string, temperature: number, effort: DeepSeekEffort = "none") {
  if (!isOfficialDeepSeek(base)) return { temperature };
  if (effort === "default") return {};
  if (effort === "none") return { temperature, thinking: { type: "disabled" } };
  return { thinking: { type: "enabled" }, reasoning_effort: effort };
}

export function deepSeekError(status: number): Error {
  const hints: Record<number, string> = {
    401: "请检查 DeepSeek API Key", 402: "DeepSeek 账户余额不足", 403: "无访问权限",
    404: "请刷新模型列表并检查模型 ID 和 API Base", 429: "请求受限，请稍后重试",
  };
  return new Error(`DeepSeek HTTP ${status}${hints[status] ? `：${hints[status]}` : ""}`);
}
