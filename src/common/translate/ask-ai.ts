export const reasoningEfforts = ["default", "none", "low", "medium", "high", "xhigh", "max"] as const;
export type ReasoningEffort = typeof reasoningEfforts[number];
export const askAiPrompt = "你是一个通用型助手 ，请简短回答用户的问题";

export function askOptions(effort: ReasoningEffort) {
  return { askAI: true, openAIReasoningEffort: effort,
    reasoningEffort: effort === "medium" || effort === "xhigh" ? "high" : effort };
}
