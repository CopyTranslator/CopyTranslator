const endpoint = "https://translate.googleapis.com/translate_a/single";

export function isGoogleChallenge(value: string): boolean {
  try {
    const u = new URL(value);
    return (u.origin === "https://www.google.com" || u.origin === "https://google.com") &&
      !u.username && !u.password && u.pathname.startsWith("/sorry/");
  } catch { return false; }
}

export type GoogleReply = { redirect: string } | { data: unknown };

// Only resume Google's continuation for this exact query; concurrent requests
// may have shared the window, but must never receive each other's translation.
export function isQueryContinuation(target: string, original: string): boolean {
  try {
    const u = new URL(target), expected = new URL(original);
    return u.origin + u.pathname === endpoint && !u.username && !u.password &&
      Array.from(expected.searchParams).every(([k, v]) => u.searchParams.get(k) === v);
  } catch { return false; }
}

// Only the official endpoint can trigger a human verification window. Never
// open a provider's arbitrary Location header, or loop on another challenge.
export async function googleQuery(params: Record<string, string>,
  get: (url: string) => Promise<GoogleReply>, verify: (location: string, original: string) => Promise<string>) {
  const url = `${endpoint}?${new URLSearchParams(params)}`;
  let reply = await get(url);
  if ("redirect" in reply) {
    if (!isGoogleChallenge(reply.redirect)) throw new Error("Google 翻译返回了非验证重定向。");
    const continuation = await verify(reply.redirect, url);
    reply = await get(isQueryContinuation(continuation, url) ? continuation : url);
    if ("redirect" in reply) throw new Error("Google 仍未放行当前请求，请稍后重试。");
  }
  return reply.data;
}
