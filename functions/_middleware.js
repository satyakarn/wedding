import { cookieCode, findInvite } from "../lib/invite.js";

// The whole site, photos included, opens only from a personal link. /admin has its own check (functions/admin/_middleware.js).
const OPEN = new Set(["/favicon-32.png", "/apple-touch-icon.png", "/icon-512.png"]);

const LOCKED = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Satya &amp; Shivangi</title><link rel="icon" href="/favicon-32.png">
<body style="margin:0;min-height:100vh;display:grid;place-content:center;padding:24px;text-align:center;background:#6d1230;color:#fdf4e3;font:18px Georgia,serif">
<h1>Satya &amp; Shivangi</h1><p>This invitation is private. Please open the personal link we sent you.</p><p lang="hi">यह निमंत्रण निजी है। कृपया हमारा भेजा हुआ आपका निजी लिंक खोलें।</p></body>`;

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  if (url.pathname === "/admin" || url.pathname.startsWith("/admin/") || OPEN.has(url.pathname)) return next();

  const asked = url.searchParams.get("i");
  if (asked && (await findInvite(env, asked))) {
    url.searchParams.delete("i");
    const secure = url.protocol === "https:" ? "; Secure" : "";
    return new Response(null, { status: 302, headers: {
      location: url.pathname + url.search,
      "set-cookie": `invite=${asked}; Path=/; Max-Age=34560000; HttpOnly; SameSite=Lax${secure}`,
      "cache-control": "no-store",
    } });
  }
  if (!(await findInvite(env, cookieCode(request)))) {
    return new Response(LOCKED, { status: 403, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  const asset = await next();
  const response = new Response(asset.body, asset);
  response.headers.set("cache-control", "private, no-cache");
  return response;
}
