import type { OpenAIChatMessage } from "./openai";
import type { OpenAIConfig } from "./types";
import { defaultEffort } from "./openai-models";

export function responsesRequest(messages: OpenAIChatMessage[], config: OpenAIConfig) {
  const effort = config.openAIReasoningEffort ?? defaultEffort;
  return {
    model: config.model,
    input: messages,
    max_output_tokens: config.maxTokens ?? 2000,
    store: false,
    stream: false,
    ...(effort === "default" ? {} : { reasoning: { effort } }),
    ...(config.fastMode ? { service_tier: "fast" } : {}),
  };
}

export interface ResponsesResult {
  status?: string;
  incomplete_details?: { reason?: string };
  output?: Array<{ type: string; role?: string; content?: Array<{ type: string; text?: string }> }>;
}

export function responsesText(data: ResponsesResult): string {
  if (data?.status === "incomplete" && data.incomplete_details?.reason === "max_output_tokens") {
    throw new Error("输出额度不足 (max_output_tokens)：请增加最大 Token 数或降低推理等级。");
  }
  if (data?.status !== "completed" || !Array.isArray(data.output)) throw new Error("Responses API 未返回完整译文。");
  const parts: string[] = [];
  for (const item of data.output) {
    if (item?.type !== "message" || item.role !== "assistant" || !Array.isArray(item.content)) continue;
    for (const part of item.content) {
      if (part?.type === "refusal") throw new Error("模型拒绝了本次请求。");
      if (part?.type === "output_text" && typeof part.text === "string") parts.push(part.text);
    }
  }
  const text = parts.join("").trim();
  if (!text) throw new Error("Responses API 未返回译文 (output_text)。");
  return text;
}
