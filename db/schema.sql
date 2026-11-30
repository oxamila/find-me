-- Found It — Lost & Found Campus Board
-- Relational schema, normalised to 3NF.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  user_id       INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  phone         TEXT,
  role          TEXT NOT NULL DEFAULT 'student'
                CHECK (role IN ('student', 'staff', 'admin')),
  password_hash TEXT NOT NULL,
  CHECK (length(full_name) BETWEEN 2 AND 80),
  CHECK (length(email) BETWEEN 5 AND 120),
  CHECK (email = lower(email)),
  CHECK (phone IS NULL OR length(phone) BETWEEN 7 AND 20)
);

CREATE TABLE IF NOT EXISTS categories (
  category_id   INTEGER PRIMARY KEY AUTOINCREMENT,
  category_name TEXT NOT NULL UNIQUE,
  CHECK (length(category_name) BETWEEN 2 AND 40)
);

CREATE TABLE IF NOT EXISTS locations (
  location_id   INTEGER PRIMARY KEY AUTOINCREMENT,
  location_name TEXT NOT NULL UNIQUE,
  CHECK (length(location_name) BETWEEN 2 AND 40)
);

CREATE TABLE IF NOT EXISTS items (
  item_id       INTEGER PRIMARY KEY AUTOINCREMENT,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL,
  color         TEXT NOT NULL,
  report_type   TEXT NOT NULL CHECK (report_type IN ('lost', 'found')),
  date_reported TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'open'
                CHECK (status IN ('open', 'claimed', 'returned')),
  category_id   INTEGER NOT NULL REFERENCES categories (category_id),
  location_id   INTEGER NOT NULL REFERENCES locations (location_id),
  reported_by   INTEGER NOT NULL REFERENCES users (user_id),
  -- Free-text item type used only when the category is "Other" (category
  -- "Other" + other_type "Laptop"). NULL for every other category, so no
  -- name is ever copied from the categories table (still 3NF).
  other_type    TEXT,
  -- Optional time of day the item was lost or found (HH:MM); NULL when the
  -- exact time is unknown.
  time_reported TEXT,
  CHECK (length(title) BETWEEN 3 AND 100),
  CHECK (length(description) BETWEEN 5 AND 1000),
  CHECK (length(color) BETWEEN 2 AND 40),
  CHECK (other_type IS NULL OR length(other_type) BETWEEN 3 AND 40),
  CHECK (date_reported GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  CHECK (time_reported IS NULL OR time_reported GLOB '[0-9][0-9]:[0-9][0-9]')
);

CREATE TABLE IF NOT EXISTS claims (
  claim_id     INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id      INTEGER NOT NULL REFERENCES items (item_id) ON DELETE CASCADE,
  claimant_id  INTEGER NOT NULL REFERENCES users (user_id),
  claim_status TEXT NOT NULL DEFAULT 'pending'
               CHECK (claim_status IN ('pending', 'approved', 'rejected')),
  claim_date   TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Verification questions the owner sets on a report: one item has many
-- questions. question/expected_answer are public/private respectively —
-- expected_answer is never rendered outside the owner/admin claim review,
-- so a scammer reading the public listing cannot copy it.
CREATE TABLE IF NOT EXISTS item_questions (
  question_id     INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id         INTEGER NOT NULL REFERENCES items (item_id) ON DELETE CASCADE,
  question        TEXT NOT NULL,
  expected_answer TEXT NOT NULL,
  CHECK (length(question) BETWEEN 8 AND 200),
  CHECK (length(expected_answer) BETWEEN 3 AND 300)
);

-- One row per answer inside a claim. question_id links it to the owner's
-- question; it is NULL for the general proof answer of an item that has no
-- questions. One answer per question per claim (unique index).
CREATE TABLE IF NOT EXISTS claim_answers (
  answer_id   INTEGER PRIMARY KEY AUTOINCREMENT,
  claim_id    INTEGER NOT NULL REFERENCES claims (claim_id) ON DELETE CASCADE,
  question_id INTEGER REFERENCES item_questions (question_id) ON DELETE CASCADE,
  answer      TEXT NOT NULL,
  CHECK (length(answer) BETWEEN 3 AND 300)
);

CREATE TABLE IF NOT EXISTS status_log (
  log_id     INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id    INTEGER NOT NULL REFERENCES items (item_id) ON DELETE CASCADE,
  old_status TEXT CHECK (old_status IS NULL OR old_status IN ('open', 'claimed', 'returned')),
  new_status TEXT NOT NULL CHECK (new_status IN ('open', 'claimed', 'returned')),
  changed_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- Private conversation between the claimant and the item owner for one claim.
-- Kept inside the app (rather than WhatsApp/phone) so messages are on the record
-- and an admin can review them if a dispute or scam is reported.
CREATE TABLE IF NOT EXISTS messages (
  message_id INTEGER PRIMARY KEY AUTOINCREMENT,
  claim_id   INTEGER NOT NULL REFERENCES claims (claim_id) ON DELETE CASCADE,
  sender_id  INTEGER NOT NULL REFERENCES users (user_id),
  body       TEXT NOT NULL,
  sent_at    TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (length(body) BETWEEN 1 AND 2000)
);

-- A user reports a suspicious listing (claim_id IS NULL) or a suspicious claim
-- (claim_id set). Admins review the open ones from the admin page.
CREATE TABLE IF NOT EXISTS flags (
  flag_id     INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id     INTEGER NOT NULL REFERENCES items (item_id) ON DELETE CASCADE,
  claim_id    INTEGER REFERENCES claims (claim_id) ON DELETE SET NULL,
  reporter_id INTEGER NOT NULL REFERENCES users (user_id),
  reason      TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'open'
              CHECK (status IN ('open', 'reviewed')),
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (length(reason) BETWEEN 3 AND 500)
);

-- One row per stored photo file. The bytes live on disk under db/uploads/<item_id>/,
-- the database only remembers which generated file belongs to which item.
CREATE TABLE IF NOT EXISTS item_images (
  image_id    INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id     INTEGER NOT NULL REFERENCES items (item_id) ON DELETE CASCADE,
  file_name   TEXT NOT NULL UNIQUE,
  uploaded_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (length(file_name) BETWEEN 10 AND 60),
  CHECK (file_name GLOB '*.[a-z][a-z][a-z]')
);

CREATE INDEX IF NOT EXISTS idx_items_category   ON items (category_id);
CREATE INDEX IF NOT EXISTS idx_items_location   ON items (location_id);
CREATE INDEX IF NOT EXISTS idx_items_reporter   ON items (reported_by);
CREATE INDEX IF NOT EXISTS idx_items_type_state ON items (report_type, status);
CREATE INDEX IF NOT EXISTS idx_claims_item      ON claims (item_id);
CREATE INDEX IF NOT EXISTS idx_claims_claimant  ON claims (claimant_id);
CREATE INDEX IF NOT EXISTS idx_log_item         ON status_log (item_id);
CREATE INDEX IF NOT EXISTS idx_images_item      ON item_images (item_id);
CREATE INDEX IF NOT EXISTS idx_messages_claim   ON messages (claim_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender  ON messages (sender_id);
CREATE INDEX IF NOT EXISTS idx_flags_item       ON flags (item_id);
CREATE INDEX IF NOT EXISTS idx_flags_reporter   ON flags (reporter_id);
CREATE INDEX IF NOT EXISTS idx_flags_status     ON flags (status);
CREATE INDEX IF NOT EXISTS idx_questions_item   ON item_questions (item_id);
CREATE INDEX IF NOT EXISTS idx_answers_claim    ON claim_answers (claim_id);
-- At most one answer per question per claim (NULL question_id = the single
-- general proof answer of a question-less item, covered by idx_answers_claim).
CREATE UNIQUE INDEX IF NOT EXISTS uq_answers_claim_question
  ON claim_answers (claim_id, question_id) WHERE question_id IS NOT NULL;
