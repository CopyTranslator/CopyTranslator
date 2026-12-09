import { Compound } from "../../src/common/translate/compound";
import { getTranslator } from "../../src/common/translate/translators";

jest.mock("../../src/common/translate/translators", () => ({ getTranslator: jest.fn() }));
jest.mock("../../src/common/event-bus", () => ({}));
jest.mock("../../src/common/configuration", () => ({ get: () => "google" }));
jest.mock("../../src/main/tracker", () => ({ tracker: { track: jest.fn() } }));
jest.mock("../../src/store", () => ({ dispatch: jest.fn() }));

it("keeps asking across inputs, isolates ordinary engines and does not reuse answers as translations", async () => {
  const create = (ai: boolean) => ({
    supportsAskAI: ai, getSupportLanguages: () => ["en", "zh-CN"],
    translate: jest.fn(async (text, from, to, config) => ({ text, from, to, engine: "",
      origin: { paragraphs: [text] }, trans: { paragraphs: [config.askAI ? "answer" : "translation"] } })),
  });
  const ai = create(true), regular = create(false);
  (getTranslator as jest.Mock).mockImplementation(id => id === "google" ? regular : ai);
  const c = new Compound(["custom-AI", "google"], "custom-AI");
  const run = (text: string) => c.translate(text, "en", "zh-CN", ["google", "custom-AI"]);
  expect((await run("one")).translation).toBe("translation");
  c.setAskEffort("high");
  expect((await run("one")).translation).toBe("answer");
  expect((await run("two")).translation).toBe("answer");
  c.setAskEffort(undefined);
  expect((await run("two")).translation).toBe("translation");
  expect(regular.translate.mock.calls.every(call => !call[3].askAI)).toBe(true);
});
