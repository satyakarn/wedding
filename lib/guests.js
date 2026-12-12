export const LIST = `SELECT i.code, i.label, i.max_guests, r.name, r.phone, r.coming, r.guests, r.note, r.updated_at
  FROM invites i LEFT JOIN replies r ON r.code = i.code`;

export const status = (row) => (row.coming === null || row.coming === undefined ? "Waiting" : row.coming ? "Yes" : "No");
