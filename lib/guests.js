export const LIST = `SELECT i.code, i.label, r.name, r.phone, r.coming, r.adults, r.kids, r.nonveg, r.vegan, r.jain, r.diet, r.note, r.updated_at
  FROM invites i LEFT JOIN replies r ON r.code = i.code`;

export const status = (row) => (row.coming === null || row.coming === undefined ? "Waiting" : row.coming ? "Yes" : "No");

export const people = (row) => (row.adults || 0) + (row.kids || 0);

export const meals = (row) => (row.coming ? [["veg", people(row) - row.nonveg - row.vegan - row.jain], ["non-veg", row.nonveg], ["vegan", row.vegan], ["Jain", row.jain]]
  .filter(([, n]) => n > 0).map(([label, n]) => `${n} ${label}`).join(", ") : "");
