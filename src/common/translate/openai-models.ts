// Keep routing explicit: a third-party service can advertise the same model IDs.
export const responsesModels = ["gpt-5.6-luna", "gpt-6.1-terra"];

export function isOfficialOpenAI(apiBase: string): boolean {
  try {
    const url = new URL(apiBase);
    return url.origin === "https://api.openai.com" &&
      url.pathname.replace(/\/+$/, "") === "/v1" &&
      !url.username && !url.password && !url.search && !url.hash;
  } catch {
    return false; // Also used while the URL is being edited.
  }
}

export const reasoningEfforts = ["default", "none", "low", "medium", "high", "xhigh", "max"] as const;
export type ReasoningEffort = typeof reasoningEfforts[number];
export const defaultEffort: ReasoningEffort = "none";
