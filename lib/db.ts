import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import Database from "better-sqlite3";

const dataDir = path.join(process.cwd(), "db");
const dbFile = path.join(dataDir, "campus.db");

const CATEGORY_NAMES = [
  "Phone",
  "Wallet",
  "ID Card",
  "Keys",
  "Bag",
  "Books",
  "Other",
];

const LOCATION_NAMES = [
  "Library",
  "Canteen",
  "Basketball Court",
  "Computer Lab",
  "Main Hall",
  "Bus Stand",
];

const ADMIN = {
  fullName: "Campus Administrator",
  email: "admin@campus.lk",
  phone: "0771234567",
  password: "Admin@123",
};

function runSchema(connection: Database.Database) {
  const sql = fs.readFileSync(path.join(dataDir, "schema.sql"), "utf8");
  connection.exec(sql);
}

function seed(connection: Database.Database) {
  const insertCategory = connection.prepare(
    "INSERT OR IGNORE INTO categories (category_name) VALUES (?)",
  );
  const insertLocation = connection.prepare(
    "INSERT OR IGNORE INTO locations (location_name) VALUES (?)",
  );

  const insertAdmin = connection.prepare(
    `INSERT OR IGNORE INTO users (full_name, email, phone, role, password_hash)
     VALUES (?, ?, ?, 'admin', ?)`,
  );

  const setup = connection.transaction(() => {
    for (const name of CATEGORY_NAMES) insertCategory.run(name);
    for (const name of LOCATION_NAMES) insertLocation.run(name);

    const exists = connection
      .prepare("SELECT 1 FROM users WHERE email = ?")
      .get(ADMIN.email);
    if (!exists) {
      insertAdmin.run(
        ADMIN.fullName,
        ADMIN.email,
        ADMIN.phone,
        bcrypt.hashSync(ADMIN.password, 10),
      );
    }
  });

  setup();
}

function createConnection() {
  fs.mkdirSync(dataDir, { recursive: true });

  const connection = new Database(dbFile);
  // Plain rollback journal: WAL would create campus.db-shm/-wal side files that
  // the dev server file watcher trips over while they are locked.
  connection.pragma("journal_mode = DELETE");
  connection.pragma("foreign_keys = ON");
  runSchema(connection);
  seed(connection);

  return connection;
}

// Kept on globalThis so the dev server reuses one connection across reloads.
const globalStore = globalThis as unknown as { campusDb?: Database.Database };

export const db = globalStore.campusDb ?? createConnection();
globalStore.campusDb = db;
