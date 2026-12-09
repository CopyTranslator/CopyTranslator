import { BrowserWindow, net, session } from "electron";
import { googleQuery, GoogleReply, isGoogleChallenge, isQueryContinuation } from "@/common/translate/google-challenge";
import type { NetworkProxyConfig } from "@/common/rule";

// In-memory cookie jar, shared only by public Google requests and their verification UI.
const partition = "google-translation";
const googleSession = () => session.fromPartition(partition);
let proxyReady: Promise<void> = Promise.resolve();
let proxy: NetworkProxyConfig | undefined;
export function setGoogleProxy(config: NetworkProxyConfig | undefined) {
  proxy = config;
  const rule = config ? `${config.protocol || "http"}://${config.host}:${config.port}` : "direct://";
  proxyReady = proxyReady.catch(() => undefined).then(() => googleSession().setProxy({ proxyRules: rule }));
  proxyReady.catch(() => console.warn("无法设置 Google 翻译会话代理"));
}

async function get(url: string): Promise<GoogleReply> {
  await proxyReady;
  return new Promise((resolve, reject) => {
    const req = net.request({ url, session: googleSession(), useSessionCookies: true, redirect: "manual" });
    const fail = (message: string) => { clearTimeout(timer); reject(new Error(message)); };
    const timer = setTimeout(() => { fail("Google 翻译连接超时。"); req.abort(); }, 15000);
    req.once("error", () => fail("Google 翻译连接失败，请检查网络代理。"));
    req.once("login", (auth, done) => {
      if (auth.isProxy && proxy && auth.host === proxy.host && auth.port === Number(proxy.port)) done(proxy.username, proxy.password);
      else done();
    });
    req.once("redirect", (_status, _method, redirect) => {
      clearTimeout(timer); resolve({ redirect }); // manual: do not follow automatically
    });
    req.once("response", response => {
      if (response.statusCode !== 200) { fail(`Google 翻译 HTTP ${response.statusCode}`); req.abort(); return; }
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.once("error", () => fail("Google 翻译连接中断。"));
      response.once("end", () => {
        clearTimeout(timer);
        try { resolve({ data: JSON.parse(Buffer.concat(chunks).toString("utf8")) }); }
        catch { fail("Google 翻译未返回有效译文。"); }
      });
    });
    req.end();
  });
}

let pending: Promise<string> | undefined;
function verify(location: string, original: string): Promise<string> {
  if (pending) return pending;
  const ses = googleSession();
  ses.setPermissionRequestHandler((_contents, _permission, allow) => allow(false));
  const win = new BrowserWindow({ width: 760, height: 680, title: "Google 验证", autoHideMenuBar: true,
    webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false,
      enableRemoteModule: false, webviewTag: false } });
  const task = new Promise<string>((resolve, reject) => {
    const stop = (message?: string, target = original) => {
      if (message) reject(new Error(message)); else resolve(target);
      if (!win.isDestroyed()) win.destroy();
    };
    const cancelDownload = (event: Electron.Event) => event.preventDefault();
    ses.on("will-download", cancelDownload);
    win.once("closed", () => {
      ses.removeListener("will-download", cancelDownload);
      reject(new Error("已关闭 Google 验证窗口。"));
    });
    const contents = win.webContents;
    contents.on("new-window", event => event.preventDefault());
    const navigate = (event: Electron.Event, target: string) => {
      if (isGoogleChallenge(target)) return;
      event.preventDefault();
      // Google's normal post-verification continuation returns to the request URL.
      stop(isQueryContinuation(target, original) ? undefined : "验证已离开 Google 翻译页面。", target);
    };
    contents.on("will-navigate", navigate);
    contents.on("will-redirect", (event, target, _inPage, mainFrame) => { if (mainFrame) navigate(event, target); });
    win.loadURL(location).catch(() => { if (!win.isDestroyed()) stop("无法打开 Google 验证页面。"); });
  });
  pending = task.finally(() => { pending = undefined; });
  return pending;
}

export const requestGoogle = (params: Record<string, string>) => googleQuery(params, get, verify);
