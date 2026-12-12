import assert from "node:assert/strict";
import test from "node:test";
import { clean, onRequestGet, onRequestPost } from "../functions/api/rsvp.js";
import { onRequest as gate } from "../functions/_middleware.js";
import { onRequestGet as adminGet, onRequestPost as adminPost } from "../functions/admin/index.js";
import { makeEnv } from "./db.js";
import { allowed } from "../lib/access.js";

const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) };
const b64 = (data) => Buffer.from(data).toString("base64url");
const env = { ACCESS_TEAM_DOMAIN: "team.example", ACCESS_AUD: "aud1" };
const pair = await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"]);
const other = await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"]);
const jwk = { ...(await crypto.subtle.exportKey("jwk", pair.publicKey)), kid: "k1" };
const certs = async () => Response.json({ keys: [jwk] });

async function ask(claims = {}, key = pair.privateKey, url = "https://site.example/admin", vars = env) {
  const body = { iss: "https://team.example", aud: ["aud1"], exp: Date.now() / 1000 + 60, ...claims };
  const signed = `${b64(JSON.stringify({ alg: "RS256", kid: "k1" }))}.${b64(JSON.stringify(body))}`;
  const signature = await crypto.subtle.sign(algorithm, key, new TextEncoder().encode(signed));
  return allowed(new Request(url, { headers: { "cf-access-jwt-assertion": `${signed}.${b64(signature)}` } }), vars, certs);
}

test("admin accepts only a valid Access token", async () => {
  assert.equal(await ask(), true);
  assert.equal(await ask({ aud: ["someone-else"] }), false);
  assert.equal(await ask({ exp: 1 }), false);
  assert.equal(await ask({ iss: "https://evil.example" }), false);
  assert.equal(await ask({}, other.privateKey), false);
  assert.equal(await ask({}, pair.privateKey, undefined, {}), false);
  assert.equal(await allowed(new Request("https://site.example/admin"), env, certs), false);
  assert.equal(await allowed(new Request("https://site.example/admin"), { LOCAL_ADMIN: "1" }, certs), false);
});

test("replies are validated", () => {
  const good = { name: " Asha ", phone: "98765 43210", coming: "yes", guests: 2 };
  assert.deepEqual(clean(good, 4), ["Asha", "919876543210", 1, 2, ""]);
  assert.deepEqual(clean({ ...good, coming: "no" }, 4), ["Asha", "919876543210", 0, 0, ""]);
  for (const bad of [{ name: " " }, { phone: "123" }, { coming: "maybe" }, { guests: 5 }, { guests: 1.5 }]) assert.equal(clean({ ...good, ...bad }, 4), null);
});

const site = "https://site.example";
const page = (path, cookie) => new Request(site + path, { headers: cookie ? { cookie } : {} });
const next = async () => new Response("the invite");

test("only an invite link opens the site and replies", async () => {
  const env = makeEnv();
  const add = (guests, origin = site) => adminPost({ env, request: new Request(`${site}/admin`, { method: "POST", headers: { origin }, body: new URLSearchParams({ action: "add", guests }) }) });
  assert.equal((await add("Sharma family, 3", "https://evil.example")).status, 403);
  await add("Sharma family, 3\nAsha");
  const { results } = await env.DB.prepare("SELECT code, label, max_guests FROM invites ORDER BY label").all();
  assert.deepEqual(results.map((r) => [r.label, r.max_guests]), [["Asha", 2], ["Sharma family", 3]]);
  const code = results[1].code;

  for (const [path, cookie] of [["/", ""], ["/1-beach-selfie.jpg", ""], ["/?i=aaaaaaaaaa", ""], ["/", "invite=aaaaaaaaaa"]]) {
    assert.equal((await gate({ env, next, request: page(path, cookie) })).status, 403, path);
  }
  const opened = await gate({ env, next, request: page(`/?i=${code}`) });
  assert.equal(opened.status, 302);
  assert.match(opened.headers.get("set-cookie"), new RegExp(`invite=${code};.*HttpOnly.*Secure`));
  assert.equal((await gate({ env, next, request: page("/", `invite=${code}`) })).status, 200);

  const send = (cookie, guests) => onRequestPost({ env, request: new Request(`${site}/api/rsvp`, { method: "POST", headers: { cookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "Ravi", phone: "9876543210", coming: "yes", guests }) }) });
  assert.equal((await send("", 1)).status, 403);
  assert.equal((await send(`invite=${code}`, 4)).status, 400);
  assert.equal((await send(`invite=${code}`, 3)).status, 200);
  assert.equal((await send(`invite=${code}`, 2)).status, 200);
  const seen = await (await onRequestGet({ env, request: page("/api/rsvp", `invite=${code}`) })).json();
  assert.deepEqual([seen.label, seen.max, seen.reply.guests, seen.reply.phone], ["Sharma family", 3, 2, undefined]);

  const html = await (await adminGet({ env, request: page("/admin") })).text();
  for (const stat of ["<b>2</b><span>People coming", "<b>1</b><span>Said yes", "<b>0</b><span>Said no", "<b>1</b><span>Waiting"]) assert.ok(html.includes(stat), stat);
  await adminPost({ env, request: new Request(`${site}/admin`, { method: "POST", headers: { origin: site }, body: new URLSearchParams({ action: "remove", code }) }) });
  assert.equal((await gate({ env, next, request: page("/", `invite=${code}`) })).status, 403);
});
