import { newCode } from "../../lib/invite.js";
import { LIST, meals, status } from "../../lib/guests.js";

const SIZE = 20;
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// One family or guest per line.
export function parseGuests(text) {
  return String(text).split("\n").map((line) => line.trim().slice(0, 80)).filter(Boolean).slice(0, 200);
}

const STYLE = `
*{box-sizing:border-box}body{margin:0;background:#faf7f2;color:#2b1d22;font:14px/1.5 Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
header{display:flex;align-items:center;gap:14px;padding:16px max(20px,calc((100% - 1040px)/2));background:#6d1230;color:#fff}header div{flex:1;min-width:0}
h1,h2{font-family:"Playfair Display",Georgia,serif;font-weight:600;margin:0}h1{font-size:22px}h2{font-size:18px}h2 em{font:600 12px Inter,sans-serif;background:#f3e9e0;border-radius:20px;padding:2px 9px;margin-left:6px;vertical-align:middle}
header p{margin:0;font-size:12px;opacity:.8}.meals{margin:0;color:#7a6a70}.diet{color:#a5301f;max-width:220px;overflow-wrap:anywhere}main{max-width:1080px;margin:0 auto;padding:20px;display:grid;gap:16px}
.stats{display:grid;grid-template-columns:repeat(5,1fr);gap:12px}.stat,.card{background:#fff;border:1px solid #eee3da;border-radius:14px;box-shadow:0 1px 2px rgb(60 20 30/5%)}
.stat{padding:14px 16px;border-top:3px solid #a81c45}.stat b{display:block;font-size:28px;font-weight:700;line-height:1.2;font-variant-numeric:tabular-nums}.stat span{color:#7a6a70;font-size:12px}
.stat.yes{border-top-color:#2E7D4F}.stat.no{border-top-color:#C0392B}.stat.waiting{border-top-color:#f29a1f}
.card{padding:18px}label{display:block;margin:8px 0 6px;color:#7a6a70}
input,textarea{font:inherit;border:1px solid #ddd0c6;border-radius:9px;background:#fff;padding:0 12px;outline-offset:1px}input{height:34px}textarea{display:block;width:100%;padding:10px 12px;margin-bottom:10px}
input:focus,textarea:focus{outline:2px solid #a81c45;border-color:transparent}
.btn{display:inline-flex;align-items:center;justify-content:center;height:34px;padding:0 14px;border:1px solid #2E7D4F;border-radius:9px;background:#2E7D4F;color:#fff;font:600 13px Inter,sans-serif;text-decoration:none;white-space:nowrap;cursor:pointer}.btn:hover{background:#246640}
.outline,.danger{background:#fff;color:#2E7D4F}.outline:hover{background:#eef6f1}.danger{color:#C0392B;border-color:#e3b1ab}.danger:hover{background:#fcefed}
.light{background:transparent;border-color:rgb(255 255 255/45%)}.light:hover{background:rgb(255 255 255/12%)}.off,.off:hover{background:#fff;color:#bbaeb3;border-color:#e8ded7;cursor:default}
.bar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:8px}.bar form,.actions,nav{display:flex;align-items:center;gap:8px}form{margin:0}
table{width:100%;border-collapse:collapse}th{text-align:left;padding:8px 10px;color:#7a6a70;font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;border-bottom:1px solid #eee3da}
td{padding:11px 10px;border-bottom:1px solid #f4ece6;vertical-align:middle}tbody tr:hover{background:#fdfaf7}strong{font-weight:600}small{display:block;color:#8d7d83;font-size:12px}.note{max-width:220px;overflow-wrap:anywhere}
.badge{display:inline-block;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600;white-space:nowrap}.badge.yes{background:#e6f3eb;color:#1f6b41}.badge.no{background:#fbeae8;color:#a5301f}.badge.waiting{background:#fdf1dc;color:#8a5a00}
.empty{text-align:center;color:#8d7d83;padding:32px}nav{justify-content:center;margin-top:14px;color:#7a6a70}
@media (max-width:760px){header{padding:14px}header .btn{font-size:0;padding:0 10px}header .btn::after{content:"Export";font-size:13px}main{padding:12px}.stats{grid-template-columns:repeat(2,1fr)}
.card{padding:14px}.bar form{width:100%}.bar input{flex:1;min-width:0;height:36px}.btn{height:36px}
thead{display:none}table,tbody,tr,td{display:block}tr{border:1px solid #eee3da;border-radius:12px;padding:8px 12px;margin-bottom:10px}td{border:0;padding:5px 0;max-width:none}
td[data-th]{display:flex;justify-content:flex-end;align-items:baseline;gap:8px;text-align:right}td[data-th]::before{content:attr(data-th);color:#8d7d83;text-align:left;margin-right:auto}td[data-th] small{display:inline}.actions{flex-wrap:wrap}}
`;

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);
  if (request.headers.get("origin") !== url.origin) return new Response("Not allowed", { status: 403 });
  const form = await request.formData();
  if (form.get("action") === "remove") {
    const code = String(form.get("code"));
    await env.DB.prepare("DELETE FROM replies WHERE code = ?1").bind(code).run();
    await env.DB.prepare("DELETE FROM invites WHERE code = ?1").bind(code).run();
  } else if (form.get("action") === "add") {
    for (const label of parseGuests(form.get("guests"))) {
      await env.DB.prepare("INSERT INTO invites (code, label) VALUES (?1, ?2)").bind(newCode(), label).run();
    }
  }
  return Response.redirect(`${url.origin}/admin`, 303);
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
  const totals = await env.DB.prepare(`SELECT COUNT(*) AS invites, COALESCE(SUM(r.coming), 0) AS yes, COALESCE(SUM(r.coming = 0), 0) AS no,
    COALESCE(SUM(r.adults), 0) AS adults, COALESCE(SUM(r.kids), 0) AS kids,
    COALESCE(SUM(r.nonveg), 0) AS nonveg, COALESCE(SUM(r.vegan), 0) AS vegan, COALESCE(SUM(r.jain), 0) AS jain,
    COALESCE(SUM(r.diet <> ''), 0) AS diets FROM invites i LEFT JOIN replies r ON r.code = i.code`).first();
  const where = "WHERE instr(lower(i.label || ' ' || COALESCE(r.name, '')), lower(?1)) > 0 OR ?1 = ''";
  const found = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM invites i LEFT JOIN replies r ON r.code = i.code ${where}`).bind(q).first()).n;
  const pages = Math.max(1, Math.ceil(found / SIZE));
  const page = Math.min(pages, Math.max(1, parseInt(url.searchParams.get("page"), 10) || 1));
  const { results } = await env.DB.prepare(`${LIST} ${where} ORDER BY i.created_at DESC, i.label LIMIT ?2 OFFSET ?3`).bind(q, SIZE, (page - 1) * SIZE).all();
  const rows = results.map((row) => {
    const link = `${url.origin}/?i=${row.code}`;
    const message = `Dear ${row.label}, we're getting married! Your personal invitation and RSVP: ${link}`;
    const state = status(row);
    return `<tr><td data-th="Invited"><strong>${esc(row.label)}</strong></td>
<td data-th="Coming"><span class="badge ${state.toLowerCase()}">${state}</span>${row.coming ? `<small>${row.adults} adults, ${row.kids} children</small>` : ""}</td>
<td data-th="Meals">${meals(row) || "—"}${row.diet ? `<small class="diet">⚠ ${esc(row.diet)}</small>` : ""}</td>
<td data-th="Replied by">${esc(row.name) || "—"}${row.phone ? `<small>+${esc(row.phone)}</small>` : ""}</td>
<td data-th="Note" class="note">${esc(row.note) || "—"}</td>
<td><div class="actions"><button type="button" class="btn outline" data-link="${esc(link)}">Copy link</button><a class="btn outline" target="_blank" rel="noreferrer" href="https://wa.me/?text=${encodeURIComponent(message)}">WhatsApp</a>
<form method="post" data-confirm="Remove ${esc(row.label)}? Their link stops working and their reply is deleted."><input type="hidden" name="action" value="remove"><input type="hidden" name="code" value="${row.code}"><button class="btn danger">Remove</button></form></div></td></tr>`;
  }).join("");
  const turn = (to, label) => (to >= 1 && to <= pages ? `<a class="btn outline" href="/admin?page=${to}&q=${encodeURIComponent(q)}">${label}</a>` : `<span class="btn off">${label}</span>`);
  const stats = [["Adults coming", totals.adults, "main"], ["Children coming", totals.kids, "main"], ["Said yes", totals.yes, "yes"], ["Said no", totals.no, "no"], ["Waiting", totals.invites - totals.yes - totals.no, "waiting"]]
    .map(([label, value, tone]) => `<div class="stat ${tone}"><b>${value}</b><span>${label}</span></div>`).join("");
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Guest list</title><link rel="icon" href="/favicon-32.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@600&display=swap">
<style>${STYLE}</style>
<header><img src="/icon-512.png" alt="" width="40" height="40"><div><h1>Guest list</h1><p>Satya &amp; Shivangi · 13 June 2027</p></div><a class="btn light" href="/admin/replies.csv">Download spreadsheet</a></header>
<main><section class="stats">${stats}</section>
<p class="meals"><b>Meals:</b> ${totals.adults + totals.kids - totals.nonveg - totals.vegan - totals.jain} vegetarian · ${totals.nonveg} non-vegetarian · ${totals.vegan} vegan · ${totals.jain} Jain · ${totals.diets} with allergy or diet notes</p>
<section class="card"><h2>Add guests</h2><form method="post"><input type="hidden" name="action" value="add"><label for="guests">One family or guest per line</label><textarea id="guests" name="guests" rows="3" required placeholder="Sharma family&#10;Asha"></textarea><button class="btn">Add and create links</button></form></section>
<section class="card"><div class="bar"><h2>Invitations <em>${totals.invites}</em></h2><form><input name="q" value="${esc(q)}" placeholder="Search by name" aria-label="Search by name"><button class="btn">Search</button></form></div>
<table><thead><tr><th>Invited</th><th>Coming</th><th>Meals and allergies</th><th>Replied by</th><th>Note</th><th>Link</th></tr></thead><tbody>${rows || '<tr><td colspan="6" class="empty">No guests to show.</td></tr>'}</tbody></table>
<nav>${turn(page - 1, "Previous")}<span>Page ${page} of ${pages}</span>${turn(page + 1, "Next")}</nav></section></main>
<script>
for (const b of document.querySelectorAll("[data-link]")) b.onclick = async () => { await navigator.clipboard.writeText(b.dataset.link); b.textContent = "Copied"; };
for (const f of document.querySelectorAll("[data-confirm]")) f.onsubmit = () => confirm(f.dataset.confirm);
</script></html>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "same-origin" } });
}
