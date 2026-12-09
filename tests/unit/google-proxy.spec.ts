import { GoogleWrapper } from "../../src/common/translate/google-wrapper";
import { googleQuery } from "../../src/common/translate/google-challenge";

function google(request: jest.Mock) {
  return new GoogleWrapper({ axios: { request }, config: { source: "google", mirror: "", token: "" } });
}

it("sends public Google requests via the injected client without requiring a token", async () => {
  const request = jest.fn().mockResolvedValue({ data: [[["你好", "Hello"]], null, "en"] });
  const result = await google(request).translate("Hello", "auto", "zh-CN");
  expect(request.mock.calls[0][0].params.q).toBe("Hello");
  expect(result.from).toBe("en");
  expect(result.trans.paragraphs).toEqual(["你好"]);
});

it("waits for human verification and makes at most one retry", async () => {
  const redirect = "https://www.google.com/sorry/index";
  const get = jest.fn().mockResolvedValue({ redirect });
  const verify = jest.fn().mockResolvedValue(undefined);
  await expect(googleQuery({ q: "Hello" }, get, verify)).rejects.toThrow(/仍未放行/);
  expect(verify).toHaveBeenCalledTimes(1);
  expect(get.mock.calls[0]).toEqual(get.mock.calls[1]);
  expect(get).toHaveBeenCalledTimes(2);
});

it("does not open a popup for redirects outside the Google verification origin", async () => {
  const verify = jest.fn();
  await expect(googleQuery({}, jest.fn().mockResolvedValue({ redirect: "https://example.org/google.com/sorry/" }), verify)).rejects.toThrow(/重定向/);
  expect(verify).not.toHaveBeenCalled();
});

it("recognizes Google's verification redirect without displaying its URL or input", async () => {
  const request = jest.fn().mockRejectedValue({ response: {
    status: 302, headers: { location: "https://www.google.com/sorry/index?continue=private" },
  } });
  await expect(google(request).translate("Hello", "en", "zh-CN")).rejects.toThrow(/^Google 翻译限制.*302.*重试。$/);
});
