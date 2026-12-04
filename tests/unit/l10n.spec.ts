import { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join, resolve } from "path";
import { L10N } from "../../src/main/l10n";

jest.mock("electron", () => ({}), { virtual: true });
jest.mock("../../src/common/env", () => ({
  env: { systemLocaleDir: "dist_locales", userLocaleDir: "dist_locales" },
}));

it("shows the user override once in the language menu", () => {
  const userDir = mkdtempSync(join(tmpdir(), "copytranslator-locales-"));
  const file = join(userDir, "en.json");
  try {
    writeFileSync(file, JSON.stringify({ localeName: "Custom English" }));
    const l10n = new L10N([resolve("dist_locales"), userDir]);

    expect(l10n.locales.filter(({ lang }) => lang === "en")).toEqual([
      { lang: "en", localeName: "Custom English" },
    ]);
    expect(l10n.getT("en").localeName).toBe("Custom English");
    expect(l10n.locales.some(({ lang }) => lang === "zh-CN")).toBe(true);
  } finally {
    unlinkSync(file);
    rmdirSync(userDir);
  }
});
