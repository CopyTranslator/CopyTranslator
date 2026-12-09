import OpenAI from "../../src/common/translate/openai";

const official = "https://api.openai.com/v1/";
const prompt = "Translate $& to English";
const completed = {
  status: "completed",
  output: [
    { type: "reasoning", summary: [{ text: "private reasoning" }] },
    { type: "message", role: "assistant", content: [
      { type: "output_text", text: "Hello" }, { type: "output_text", text: "\nWorld" },
    ] },
  ],
};

function client(post: jest.Mock, config: object = {}) {
  return new OpenAI({ axios: { post }, config: {
    apiKey: "test-key", apiBase: official, model: "gpt-5.6-luna", prompt: "Translate {text} to {to}",
    temperature: 0, maxTokens: 1200, ...config,
  } });
}

it.each([
  ["gpt-5.6-luna", undefined, "none"], ["gpt-6.1-terra", "high", "high"],
  ["gpt-5.6-luna", "default", undefined], ["gpt-6.1-terra", "none", "none"],
])("routes %s with effort %s to Responses", async (model, reasoningEffort, expected) => {
  const post = jest.fn().mockResolvedValue({ data: completed });
  const result = await client(post, { model, openAIReasoningEffort: reasoningEffort }).translate("$&", "auto", "en");
  expect(post.mock.calls[0][0]).toBe(official + "responses");
  expect(post.mock.calls[0][1]).toEqual({
    model, input: [{ role: "user", content: prompt }], store: false, stream: false, max_output_tokens: 1200,
    ...(expected ? { reasoning: { effort: expected } } : {}),
  });
  expect(result.trans.paragraphs).toEqual(["Hello", "World"]);
});

it("enables Fast only when requested, independently of reasoning effort", async () => {
  const post = jest.fn().mockResolvedValue({ data: completed });
  const t = client(post, { fastMode: true });
  await t.translate("Hello", "auto", "en");
  await t.translate("Hello", "auto", "en", { ...t.config, openAIReasoningEffort: "high" });
  expect(post.mock.calls.map(([, b]) => [b.service_tier, b.reasoning.effort])).toEqual([["fast", "none"], ["fast", "high"]]);
});

it.each([
  [official, "gpt-4o-mini"], ["https://api.openai.com.example/v1/", "gpt-5.6-luna"],
  ["http://localhost:11434/v1/", "gpt-6.1-terra"],
])("keeps the Chat Completions contract for %s %s", async (apiBase, model) => {
  const post = jest.fn().mockResolvedValue({ data: { choices: [{ message: { content: " Hi " } }] } });
  const result = await client(post, { apiBase, model, openAIReasoningEffort: "high", fastMode: apiBase !== official }).translate("$&", "auto", "en");
  expect(post.mock.calls[0][0]).toBe(apiBase + "chat/completions");
  expect(post.mock.calls[0][1]).toEqual({ model, messages: [{ role: "user", content: prompt }],
    temperature: 0, max_tokens: 1200, stream: false });
  expect(result.trans.paragraphs).toEqual(["Hi"]);
});

it("does not present a truncated translation or reasoning as the answer", async () => {
  const post = jest.fn().mockResolvedValueOnce({ data: { ...completed, status: "incomplete",
    incomplete_details: { reason: "max_output_tokens" } } }).mockResolvedValueOnce({ data: {
    status: "completed", output: [completed.output[0]],
  } });
  const translator = client(post);
  await expect(translator.translate("a", "en", "zh-CN")).rejects.toThrow(/max_output_tokens/);
  await expect(translator.translate("a", "en", "zh-CN")).rejects.toThrow(/output_text/);
});

it("reports HTTP status and parameter without echoing headers or API error messages", async () => {
  const post = jest.fn().mockRejectedValue({ config: { headers: { Authorization: "Bearer test-key" } },
    response: { status: 400, data: { error: { code: "unsupported_parameter", param: "reasoning.effort",
      message: "sensitive prompt" } } } });
  await expect(client(post).translate("a", "en", "zh-CN")).rejects.toThrow(
    /^API_SERVER_ERROR \(HTTP 400, code=unsupported_parameter, param=reasoning\.effort\)$/
  );
});
