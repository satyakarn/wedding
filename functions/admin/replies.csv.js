import { LIST, people, status } from "../../lib/guests.js";

// A leading quote stops a spreadsheet running a guest's text as a formula.
const cell = (value) => `"${String(value ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;

export async function onRequestGet({ request, env }) {
  const origin = new URL(request.url).origin;
  const { results } = await env.DB.prepare(`${LIST} ORDER BY i.label`).all();
  const lines = [["Invited", "Coming", "People", "Adults", "Children", "Vegetarian", "Non-vegetarian", "Vegan", "Jain", "Allergies or restrictions", "Replied by", "Phone", "Note", "Updated (UTC)", "Link"],
    ...results.map((r) => [r.label, status(r), people(r), r.adults, r.kids, r.coming ? people(r) - r.nonveg - r.vegan - r.jain : 0, r.nonveg, r.vegan, r.jain, r.diet, r.name, r.phone, r.note, r.updated_at, `${origin}/?i=${r.code}`])];
  return new Response("﻿" + lines.map((l) => l.map(cell).join(",")).join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="guests.csv"', "cache-control": "no-store" },
  });
}
