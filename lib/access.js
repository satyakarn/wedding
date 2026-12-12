// Checks the Cloudflare Access token itself, so /admin stays closed on any address that Access does not cover (such as *.pages.dev).
const decode = (part) => Uint8Array.from(atob(part.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const json = (part) => JSON.parse(new TextDecoder().decode(decode(part)));

export async function allowed(request, env, fetcher = fetch) {
  const host = new URL(request.url).hostname;
  if (env.LOCAL_ADMIN === "1" && (host === "localhost" || host === "127.0.0.1")) return true;
  const { ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: aud } = env;
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!team || !aud || !token) return false;
  try {
    const [head, payload, signature] = token.split(".");
    const { kid, alg } = json(head);
    const claims = json(payload);
    if (alg !== "RS256" || claims.iss !== `https://${team}` || ![claims.aud].flat().includes(aud) || !(claims.exp > Date.now() / 1000)) return false;
    const { keys } = await (await fetcher(`https://${team}/cdn-cgi/access/certs`)).json();
    const jwk = keys.find((k) => k.kid === kid);
    if (!jwk) return false;
    const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
    const key = await crypto.subtle.importKey("jwk", jwk, algorithm, false, ["verify"]);
    return await crypto.subtle.verify(algorithm, key, decode(signature), new TextEncoder().encode(`${head}.${payload}`));
  } catch {
    return false;
  }
}
