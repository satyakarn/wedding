import { cookieCode, findInvite } from "../../lib/invite.js";

const reply = (status, body) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

const FIELDS = ["name", "phone", "coming", "adults", "kids", "nonveg", "vegan", "jain", "diet", "note"];
const UPSERT = `INSERT INTO replies (code, ${FIELDS.join(", ")}) VALUES (?1, ${FIELDS.map((_, i) => `?${i + 2}`).join(", ")})
  ON CONFLICT (code) DO UPDATE SET ${FIELDS.map((f, i) => `${f} = ?${i + 2}`).join(", ")}, updated_at = datetime('now')`;
const MOST = 99; // any family fits; this only stops nonsense

export function clean(input) {
  const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
  let phone = text(input.phone, 30).replace(/[^\d]/g, "").replace(/^0+/, "");
  if (phone.length === 10) phone = `91${phone}`; // an Indian number typed without +91
  const name = text(input.name, 80);
  const coming = input.coming === "yes" ? 1 : input.coming === "no" ? 0 : null;
  if (!name || phone.length < 11 || phone.length > 15 || coming === null) return null;
  const counts = ["adults", "kids", "nonveg", "vegan", "jain"].map((key) => (coming ? Number(input[key] || 0) : 0));
  if (counts.some((n) => !Number.isInteger(n) || n < 0 || n > MOST)) return null;
  const [adults, kids, nonveg, vegan, jain] = counts;
  if (coming && (adults < 1 || nonveg + vegan + jain > adults + kids)) return null;
  return [name, phone, coming, ...counts, coming ? text(input.diet, 500) : "", text(input.note, 500)];
}

// What the page needs to greet this guest. The phone number is not sent back, in case the link was forwarded.
export async function onRequestGet({ request, env }) {
  const invite = await findInvite(env, cookieCode(request));
  if (!invite) return reply(403, { error: "invite" });
  const earlier = await env.DB.prepare("SELECT name, coming, adults, kids, nonveg, vegan, jain, diet, note FROM replies WHERE code = ?1").bind(invite.code).first();
  return reply(200, { label: invite.label, reply: earlier || null });
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return reply(403, { error: "origin" });
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply(415, { error: "type" });
  const invite = await findInvite(env, cookieCode(request));
  if (!invite) return reply(403, { error: "invite" });
  const body = await request.text();
  if (body.length > 4000) return reply(413, { error: "size" });
  let input;
  try { input = JSON.parse(body); } catch { return reply(400, { error: "json" }); }
  if (!input || typeof input !== "object") return reply(400, { error: "json" });
  const row = clean(input);
  if (!row) return reply(400, { error: "fields" });
  await env.DB.prepare(UPSERT).bind(invite.code, ...row).run();
  return reply(200, { ok: true });
}
