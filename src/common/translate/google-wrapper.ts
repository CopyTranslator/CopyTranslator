import { Translator, Language, TranslateResult } from "./types";
import { Simply } from "./simply";
import { Lingva, defaultLingvaConfig } from "./lingva";

export interface GoogleWrapperConfig {
  token?: string;
  mirror: string | undefined;      // Google mirror URL
  source: "google" | "simply" | "lingva";  // 使用哪个后端
}

export class GoogleWrapper implements Translator {
  readonly name = "Google";
  config: GoogleWrapperConfig;
  private axios: any;
  private requestOfficial?: (params: Record<string, string>) => Promise<unknown>;
  private simplyTranslator: Simply | null = null;
  private lingvaTranslator: Lingva | null = null;

  constructor({ axios, config, requestOfficial }: { axios: any; config: GoogleWrapperConfig; requestOfficial?: (params: Record<string, string>) => Promise<unknown> }) {
    this.axios = axios;
    this.requestOfficial = requestOfficial;
    this.config = config;
  }

  private async translateGoogle(text: string, from: Language, to: Language): Promise<TranslateResult> {
    // The pinned @opentranslate/google rejects empty tokens before sending a
    // request, although its public gtx endpoint accepts requests without tk.
    const mirror = this.config.mirror?.trim().replace(/\/+$/, "");
    const base = mirror || "https://translate.googleapis.com";
    const params = { client: "gtx", dt: "t", sl: from === "fil" ? "tl" : from,
      tl: to === "fil" ? "tl" : to, q: text, ...(this.config.token ? { tk: this.config.token } : {}) };
    let data: any;
    if (!mirror && this.requestOfficial) data = await this.requestOfficial(params);
    else try {
      const res = await this.axios.request({
        url: `${base}/translate_a/single`, method: mirror ? "post" : "get",
        params,
        maxRedirects: 0,
      });
      data = res.data;
    } catch (error) {
      const status = error?.response?.status;
      const location = error?.response?.headers?.location || "";
      if (status === 429 || /google\.com\/sorry\//i.test(location)) {
        throw new Error(`Google 翻译限制了当前出口的请求（HTTP ${status}），请稍后重试。`);
      }
      throw new Error(status ? `Google 翻译 HTTP ${status}` : "Google 翻译连接失败，请检查网络代理设置。");
    }
    if (!Array.isArray(data?.[0])) throw new Error("Google 翻译未返回有效译文。");
    const paragraphs = data[0].map((part: any) => part?.[0]).filter((s: any) => typeof s === "string" && s.length);
    if (!paragraphs.length) throw new Error("Google 翻译未返回有效译文。");
    return { engine: "google", text, from: data[2] === "tl" ? "fil" : data[2] || from,
      to, origin: { paragraphs: text.split(/\n+/) }, trans: { paragraphs } };
  }

  private getSimplyTranslator(): Simply {
    if (!this.simplyTranslator) {
      this.simplyTranslator = new Simply({
        axios: this.axios,
        config: { URL: "https://simplytranslate.org" },
      });
    }
    return this.simplyTranslator;
  }

  private getLingvaTranslator(): Lingva {
    if (!this.lingvaTranslator) {
      this.lingvaTranslator = new Lingva({
        axios: this.axios,
        config: defaultLingvaConfig,
      });
    }
    return this.lingvaTranslator;
  }

  makeitGoogle(result: TranslateResult): TranslateResult {
    // 将结果包装成 Google 翻译的格式，方便后续处理
    return {
      ...result,
      engine: "google",
    };
  }

  get translator(): Translator {
    switch (this.config.source) {
      case "simply":
        return this.getSimplyTranslator();
      case "lingva":
        return this.getLingvaTranslator();
      default:
        throw new Error(`Unknown Google source: ${this.config.source}`);
    }
  }

  async translate(
    text: string,
    from: Language,
    to: Language
  ): Promise<TranslateResult> {
    if (this.config.source === "google") return this.translateGoogle(text, from, to);
    return this.translator.translate(text, from, to).then((res) => this.makeitGoogle(res));
  }

  async detect(text: string): Promise<Language> {
    if (this.config.source === "google") {
      return this.translateGoogle(text, "auto", "zh-CN").then(result => result.from, () => "auto");
    }
    return this.translator.detect(text);
  }

  getSupportLanguages(): Language[] {
    // 所有后端都支持相同的语言集（实际上可能略有不同，但为了简化返回通用集）
    return [
      "auto",
      "zh-CN",
      "zh-TW",
      "en",
      "ja",
      "ko",
      "fr",
      "es",
      "ru",
      "de",
      "it",
      "pt",
      "vi",
      "id",
      "th",
      "ms",
      "ar",
      "hi",
      "nl",
      "pl",
      "sv",
      "no",
      "da",
      "fi",
      "cs",
      "ro",
      "hu",
      "el",
      "uk",
      "bg",
      "hr",
      "sk",
      "sl",
      "et",
      "lv",
      "lt",
      "sr",
      "he",
      "fa",
      "bn",
      "ta",
      "te",
      "mr",
      "ur",
      "gu",
      "kn",
      "ml",
      "pa",
      "ne",
      "si",
      "km",
      "lo",
      "my",
      "ka",
      "hy",
      "az",
      "kk",
      "uz",
      "ky",
      "tg",
      "mn",
      "am",
      "sw",
      "af",
      "sq",
      "be",
      "bs",
      "ca",
      "cy",
      "eo",
      "eu",
      "fil",
      "ga",
      "gd",
      "gl",
      "ha",
      "haw",
      "hmn",
      "ht",
      "ig",
    ];
  }
}
