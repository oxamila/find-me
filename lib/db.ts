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

// CREATE TABLE IF NOT EXISTS cannot add columns to a table that already exists,
// so databases created before a column existed get it patched in here. The
// schema upgrades (other_type, time_reported; one-question -> item_questions /
// multi-answer claims) are migrated in place so existing demo data survives.
function migrate(connection: Database.Database) {
  const itemColumns = connection.prepare("PRAGMA table_info(items)").all() as {
    name: string;
  }[];
  const itemNames = new Set(itemColumns.map((column) => column.name));

  if (!itemNames.has("other_type")) {
    connection.exec("ALTER TABLE items ADD COLUMN other_type TEXT");
  }

  if (!itemNames.has("time_reported")) {
    connection.exec(
      "ALTER TABLE items ADD COLUMN time_reported TEXT " +
        "CHECK (time_reported IS NULL OR time_reported GLOB '[0-9][0-9]:[0-9][0-9]')",
    );
  }

  // Pre-multi-question schema: the owner's single question/answer pair lived
  // on items. Move every non-null pair into item_questions, then drop the
  // columns (schema.sql already created the new table on this connection).
  if (itemNames.has("verification_question")) {
    connection.exec(`
      INSERT INTO item_questions (item_id, question, expected_answer)
      SELECT item_id, verification_question, expected_answer
      FROM items
      WHERE verification_question IS NOT NULL
        AND expected_answer IS NOT NULL
        AND length(verification_question) BETWEEN 8 AND 200
        AND length(expected_answer) BETWEEN 3 AND 300
    `);
    connection.exec("ALTER TABLE items DROP COLUMN verification_question");
    connection.exec("ALTER TABLE items DROP COLUMN expected_answer");
  }

  // claims.proof_answer -> claim_answers: rebuild the table (SQLite cannot
  // drop a NOT NULL column) keeping claim ids, and keep the old proof answer
  // as the general answer row (question_id NULL) of that claim.
  const claimColumns = connection.prepare("PRAGMA table_info(claims)").all() as {
    name: string;
  }[];
  const claimNames = new Set(claimColumns.map((column) => column.name));

  if (claimNames.has("proof_answer")) {
    connection.pragma("foreign_keys = OFF");
    try {
      const rebuild = connection.transaction(() => {
        // Copy the old proof answer out first — the old table disappears below.
        connection.exec(`
          CREATE TEMP TABLE old_claim_answers AS
            SELECT claim_id, proof_answer FROM claims
            WHERE proof_answer IS NOT NULL
              AND length(proof_answer) BETWEEN 3 AND 300;

          CREATE TABLE claims_v2 (
            claim_id     INTEGER PRIMARY KEY AUTOINCREMENT,
            item_id      INTEGER NOT NULL REFERENCES items (item_id) ON DELETE CASCADE,
            claimant_id  INTEGER NOT NULL REFERENCES users (user_id),
            claim_status TEXT NOT NULL DEFAULT 'pending'
                         CHECK (claim_status IN ('pending', 'approved', 'rejected')),
            claim_date   TEXT NOT NULL DEFAULT (datetime('now'))
          );
          INSERT INTO claims_v2 (claim_id, item_id, claimant_id, claim_status, claim_date)
            SELECT claim_id, item_id, claimant_id, claim_status, claim_date FROM claims;
          DROP TABLE claims;
          ALTER TABLE claims_v2 RENAME TO claims;
          CREATE INDEX IF NOT EXISTS idx_claims_item     ON claims (item_id);
          CREATE INDEX IF NOT EXISTS idx_claims_claimant ON claims (claimant_id);

          INSERT INTO claim_answers (claim_id, question_id, answer)
            SELECT claim_id, NULL, proof_answer FROM old_claim_answers;
          DROP TABLE old_claim_answers;
        `);
      });
      rebuild();

      const broken = connection.pragma("foreign_key_check") as unknown[];
      if (broken.length > 0) {
        throw new Error("claims rebuild left dangling foreign keys");
      }
    } finally {
      connection.pragma("foreign_keys = ON");
    }
  }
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
  migrate(connection);
  seed(connection);

  return connection;
}

// Kept on globalThis so the dev server reuses one connection across reloads.
const globalStore = globalThis as unknown as { campusDb?: Database.Database };

export const db = globalStore.campusDb ?? createConnection();
globalStore.campusDb = db;
