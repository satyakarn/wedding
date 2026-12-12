import { cookieCode, findInvite } from "../../lib/invite.js";

const reply = (status, body) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

const UPSERT = `INSERT INTO replies (code, name, phone, coming, guests, note) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
  ON CONFLICT (code) DO UPDATE SET name = ?2, phone = ?3, coming = ?4, guests = ?5, note = ?6, updated_at = datetime('now')`;

export function clean(input, maxGuests) {
  const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
  let phone = text(input.phone, 30).replace(/[^\d]/g, "").replace(/^0+/, "");
  if (phone.length === 10) phone = `91${phone}`; // an Indian number typed without +91
  const name = text(input.name, 80);
  const coming = input.coming === "yes" ? 1 : input.coming === "no" ? 0 : null;
  const guests = coming ? Number(input.guests) : 0;
  if (!name || phone.length < 11 || phone.length > 15 || coming === null) return null;
  if (coming && !(Number.isInteger(guests) && guests >= 1 && guests <= maxGuests)) return null;
  return [name, phone, coming, guests, text(input.note, 500)];
}

// What the page needs to greet this guest. The phone number is not sent back, in case the link was forwarded.
export async function onRequestGet({ request, env }) {
  const invite = await findInvite(env, cookieCode(request));
  if (!invite) return reply(403, { error: "invite" });
  const earlier = await env.DB.prepare("SELECT name, coming, guests, note FROM replies WHERE code = ?1").bind(invite.code).first();
  return reply(200, { label: invite.label, max: invite.max_guests, reply: earlier || null });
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
  const row = clean(input, invite.max_guests);
  if (!row) return reply(400, { error: "fields" });
  await env.DB.prepare(UPSERT).bind(invite.code, ...row).run();
  return reply(200, { ok: true });
}
