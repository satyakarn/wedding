// The parts of D1 the functions use, on Node's built-in SQLite.
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

export function makeEnv() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
  const prepare = (sql) => {
    const statement = db.prepare(sql);
    const make = (args) => ({
      bind: (...next) => make(next),
      first: async () => statement.get(...args) ?? null,
      all: async () => ({ results: statement.all(...args) }),
      run: async () => statement.run(...args),
    });
    return make([]);
  };
  return { DB: { prepare } };
}
