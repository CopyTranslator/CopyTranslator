import { chatOptions, deepSeekError } from "../../src/common/translate/deepseek-options";

it.each(["https://api.deepseek.com", "https://api.deepseek.com/v1/"])(
  "disables thinking for translation unless the user selects an effort: %s", base => {
    expect(chatOptions(base, 0)).toEqual({ temperature: 0, thinking: { type: "disabled" } });
    expect(chatOptions(base, 0.3, "high")).toEqual({ thinking: { type: "enabled" }, reasoning_effort: "high" });
    expect(chatOptions(base, 0.3, "default")).toEqual({});
  }
);

it.each(["https://api.deepseek.com.example/v1", "http://localhost:11434/v1", "https://api.openai.com/v1"])(
  "preserves a third-party request even if the provider still has an effort saved: %s", base => {
    expect(chatOptions(base, 0.7, "max")).toEqual({ temperature: 0.7 });
  }
);

it("distinguishes insufficient balance from throttling", () => {
  expect(deepSeekError(402).message).toMatch(/402.*余额/);
  expect(deepSeekError(429).message).toMatch(/429.*受限/);
});
