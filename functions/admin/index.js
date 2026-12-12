import { newCode } from "../../lib/invite.js";
import { LIST, status } from "../../lib/guests.js";

const SIZE = 20;
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// One guest per line: "Name, how many may come". The number is optional (2).
export function parseGuests(text) {
  return String(text).split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 200).map((line) => {
    const found = /^(.*?)[,\t]\s*(\d+)$/.exec(line);
    const label = (found ? found[1] : line).trim().slice(0, 80);
    const max = found ? Math.min(20, Math.max(1, Number(found[2]))) : 2;
    return { label, max };
  }).filter((guest) => guest.label);
}

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);
  if (request.headers.get("origin") !== url.origin) return new Response("Not allowed", { status: 403 });
  const form = await request.formData();
  if (form.get("action") === "remove") {
    const code = String(form.get("code"));
    await env.DB.prepare("DELETE FROM replies WHERE code = ?1").bind(code).run();
    await env.DB.prepare("DELETE FROM invites WHERE code = ?1").bind(code).run();
  } else if (form.get("action") === "add") {
    for (const { label, max } of parseGuests(form.get("guests"))) {
      await env.DB.prepare("INSERT INTO invites (code, label, max_guests) VALUES (?1, ?2, ?3)").bind(newCode(), label, max).run();
    }
  }
  return Response.redirect(`${url.origin}/admin`, 303);
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
  const totals = await env.DB.prepare(`SELECT COUNT(*) AS invites, COALESCE(SUM(r.coming), 0) AS yes, COALESCE(SUM(r.coming = 0), 0) AS no,
    COALESCE(SUM(r.guests), 0) AS people FROM invites i LEFT JOIN replies r ON r.code = i.code`).first();
  const where = "WHERE instr(lower(i.label || ' ' || COALESCE(r.name, '')), lower(?1)) > 0 OR ?1 = ''";
  const found = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM invites i LEFT JOIN replies r ON r.code = i.code ${where}`).bind(q).first()).n;
  const pages = Math.max(1, Math.ceil(found / SIZE));
  const page = Math.min(pages, Math.max(1, parseInt(url.searchParams.get("page"), 10) || 1));
  const { results } = await env.DB.prepare(`${LIST} ${where} ORDER BY i.created_at DESC, i.label LIMIT ?2 OFFSET ?3`).bind(q, SIZE, (page - 1) * SIZE).all();
  const rows = results.map((row) => {
    const link = `${url.origin}/?i=${row.code}`;
    const message = `Dear ${row.label}, we're getting married! Your personal invitation and RSVP: ${link}`;
    return `<tr><td><b>${esc(row.label)}</b><br><small>up to ${row.max_guests}</small></td><td>${status(row)}${row.coming ? ` · ${row.guests}` : ""}</td>
<td>${esc(row.name)}${row.phone ? `<br><small>+${esc(row.phone)}</small>` : ""}</td><td>${esc(row.note)}</td>
<td><div class="a"><button type="button" class="o" data-link="${esc(link)}">Copy link</button><a class="o" target="_blank" rel="noreferrer" href="https://wa.me/?text=${encodeURIComponent(message)}">WhatsApp</a>
<form method="post" data-confirm="Remove ${esc(row.label)}? Their link stops working and their reply is deleted."><input type="hidden" name="action" value="remove"><input type="hidden" name="code" value="${row.code}"><button class="r">Remove</button></form></div></td></tr>`;
  }).join("");
  const turn = (to, label) => (to >= 1 && to <= pages ? `<a class="o" href="/admin?page=${to}&q=${encodeURIComponent(q)}">${label}</a>` : "");
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Guest list</title><link rel="icon" href="/favicon-32.png">
<style>*{box-sizing:border-box}body{margin:0;padding:20px;background:#fdf4e3;color:#4a1a2c;font:16px Georgia,serif}h1{color:#6d1230}.t{overflow-x:auto}table{width:100%;border-collapse:collapse;background:#fff}
th,td{padding:8px 10px;border-bottom:1px solid #f0dcc0;text-align:left;vertical-align:top}th{background:#6d1230;color:#fff}a{color:#a81c45}nav,.a,.s{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.a{margin:0}
textarea,input{font:inherit;padding:6px 10px;border:1px solid #c9b8a8;border-radius:8px}textarea{width:100%;max-width:480px;display:block;margin-bottom:8px}
button,.o{font:14px Georgia,serif;padding:6px 14px;border-radius:30px;border:2px solid #2E7D4F;background:#2E7D4F;color:#fff;cursor:pointer;text-decoration:none}.o{background:#fff;color:#2E7D4F}.r{background:#fff;border-color:#C0392B;color:#C0392B}form{margin:0}</style>
<h1>Guest list</h1>
<p><b>${totals.people}</b> people coming · ${totals.yes} yes · ${totals.no} no · ${totals.invites - totals.yes - totals.no} waiting · <a href="/admin/replies.csv">Download spreadsheet</a></p>
<form method="post"><input type="hidden" name="action" value="add"><label>Add guests, one per line: name, how many may come<textarea name="guests" rows="4" required placeholder="Sharma family, 4&#10;Asha, 1"></textarea></label><button>Add and create links</button></form>
<form class="s"><input name="q" value="${esc(q)}" placeholder="Search by name"><button>Search</button></form>
<div class="t"><table><tr><th>Invited</th><th>Coming</th><th>Replied by</th><th>Note</th><th>Link</th></tr>${rows || '<tr><td colspan="5">No guests to show.</td></tr>'}</table></div>
<nav>${turn(page - 1, "Previous")} Page ${page} of ${pages} ${turn(page + 1, "Next")}</nav>
<script>
for (const b of document.querySelectorAll("[data-link]")) b.onclick = async () => { await navigator.clipboard.writeText(b.dataset.link); b.textContent = "Copied"; };
for (const f of document.querySelectorAll("[data-confirm]")) f.onsubmit = () => confirm(f.dataset.confirm);
</script>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "same-origin" } });
}
