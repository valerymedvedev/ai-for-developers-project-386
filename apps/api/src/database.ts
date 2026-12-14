import { DatabaseSync } from "node:sqlite";

export function connect(path: string) {
  const db = new DatabaseSync(path);
  try {
    db.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=1000; PRAGMA synchronous=FULL");
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

export function withDatabase<T>(path: string, action: (db: DatabaseSync) => T) {
  const db = connect(path);
  try {
    return action(db);
  } finally {
    db.close();
  }
}

export function initialize(db: DatabaseSync) {
  db.exec("PRAGMA journal_mode=WAL; BEGIN IMMEDIATE");
  try {
    const existing = db
      .prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='meeting_types'")
      .get();
    db.exec(`CREATE TABLE IF NOT EXISTS meeting_types (
      id TEXT PRIMARY KEY CHECK(length(id) BETWEEN 1 AND 64 AND trim(id) <> ''),
      name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 100 AND trim(name) <> ''),
      description TEXT CHECK(length(description)<=1000),
      duration_minutes INTEGER NOT NULL CHECK(duration_minutes BETWEEN 15 AND 120),
      created_at INTEGER NOT NULL
    ) STRICT`);
    if (!existing) {
      const insert = db.prepare(
        "INSERT INTO meeting_types(id,name,duration_minutes,created_at) VALUES (?,?,?,?)",
      );
      insert.run("intro", "Знакомство", 30, Date.now());
      insert.run("consultation", "Консультация", 60, Date.now());
    }
    db.exec("COMMIT");
  } catch (error) {
    if (db.isTransaction) db.exec("ROLLBACK");
    throw error;
  }
}
