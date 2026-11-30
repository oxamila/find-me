# Found It — Lost & Found Campus Board

A small web application for reporting and claiming lost and found items on campus.
Built for the course **ICT 2308 Database Systems**, Rajarata University of Sri Lanka.

## Setup

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

The SQLite file `db/campus.db` is created automatically on the first run. The schema in
`db/schema.sql` is applied and the board is seeded with seven categories, six locations
and one admin account. Existing databases are upgraded automatically at startup — new
columns (such as `items.other_type`) are patched in with `ALTER TABLE`, and tables added
later (`item_questions`, `claim_answers`) are created and back-filled from the old columns
while keeping every existing row ID. To start over, stop the server, delete `db/campus.db`
and `db/uploads/` and run the app again.

The project ships an `.npmrc` with `ignore-scripts=true`. `better-sqlite3` already contains
prebuilt binaries for every platform, so no compiler is needed and `npm install` stays fast
and works on a plain machine without Visual Studio.

For a production build:

```bash
npm run build
npm start
```

## Default admin login

| Field | Value |
| --- | --- |
| Email | `admin@campus.lk` |
| Password | `Admin@123` |

Use it on the `/login` page. The account can be edited from the admin page.

## Technology

- Next.js 16 (App Router, TypeScript, Server Actions)
- SQLite accessed directly with `better-sqlite3` — plain parameterised SQL, no ORM
- Tailwind CSS 4 for styling
- `bcryptjs` for password hashing, `jose` for signed session cookies, `zod` for input validation

## Database design

Eleven tables, normalised to third normal form.

| Table | Purpose |
| --- | --- |
| `users` | Accounts: name, unique email, phone, role (student/staff/admin), bcrypt password hash |
| `categories` | Item categories, names are unique |
| `locations` | Campus locations, names are unique |
| `items` | Lost/found reports with a status, colour, date, an optional time of day, an optional free-text item type for the `Other` category, and foreign keys to category, location and reporter |
| `item_questions` | The verification questions of one item (question text plus the private expected answer); an item has none or several |
| `claims` | A user's claim on an item with a pending/approved/rejected state |
| `claim_answers` | One row per answer the claimant gave: which question it answers (`NULL` = the general proof answer on a question-less item) and the answer text |
| `messages` | One row per message in the private conversation of a claim (sender, body, timestamp) |
| `flags` | A user's report about a suspicious listing or claim: reason, open/reviewed state, optional link to the claim |
| `status_log` | One row per status change of an item (old status, new status, timestamp) |
| `item_images` | One row per photo of an item, pointing at the generated file name on disk |

**Why 3NF:** every non-key column depends on the key, the whole key and nothing but the key.
There are no repeating groups, and no transitive dependencies: an item stores `category_id`
and `location_id` rather than the category or location name, so names are stored exactly once
in their own tables — a typed "Other" place becomes a location row of its own, so an item still
only ever stores the location id; the reporter's details are never copied onto an item or a
claim, only referenced through `reported_by` / `claimant_id`. Verification questions live in their own
table instead of a repeated `question_1` … `question_5` column set on `items`, and an item's
expected answers are never copied onto a claim — `claim_answers` links back to the question
it answers, so the same answer row stays correct even if the item is edited. `status_log`
records real transitions only, so nothing derived (such as "days since reported") is stored.
`item_images` stores only which file belongs to which item — the photo bytes live on disk, so
no query ever drags binary data through the application. `messages` and `flags` store only
their text plus foreign keys; a report keeps pointing at its item even if the claim it was
about is removed. Candidate keys are enforced: `users.email`, `categories.category_name`,
`locations.location_name` and `item_images.file_name` are unique, and the unique index
`uq_answers_claim_question` guarantees the "one answer per question per claim" rule, so a
double submit cannot record the same answer twice.

### Relationships (ER diagram)

```text
users 1 ──────────< items >────────── 1 categories
  │                  │
  │                  ├─────────────── 1 locations
  │                  │
  │                  ├───────────────< item_questions
  │                  │
  │                  ├───────────────< status_log
  │                  │
  │                  ├───────────────< item_images
  │                  │
  │                  ├───────────────< flags >────────── 1 users
  │                  │
  │                  └───────────────< claims >────────── 1 users
  │                                    │
  │                                    ├────< claim_answers >── 1 item_questions
  │                                    │
  │                                    └────< messages >────── 1 users
```

- `users.user_id` → `items.reported_by` (a user reports many items)
- `categories.category_id` → `items.category_id` (a category groups many items)
- `locations.location_id` → `items.location_id` (a location covers many items)
- `items.item_id` → `item_questions.item_id`, `claims.item_id`, `status_log.item_id`,
  `item_images.item_id`, `flags.item_id` (all delete with their item, `ON DELETE CASCADE`)
- `users.user_id` → `claims.claimant_id` (a user can file several claims)
- `item_questions.question_id` → `claim_answers.question_id` (a question has one answer per
  claim, `ON DELETE CASCADE`); `claim_answers.question_id` is `NULL` for the general proof
  answer of an item that has no questions
- `claims.claim_id` → `claim_answers.claim_id` and `messages.claim_id` (a claim carries its
  answers and one conversation, `ON DELETE CASCADE`); `messages.sender_id` and
  `flags.reporter_id` point back at `users`
- `flags.claim_id` is optional: set when a specific claim is reported, `NULL` when the
  whole listing is reported (`ON DELETE SET NULL`)

Deleting a category or location that is still used by an item is blocked, so the board never
points at a missing value.

## Features

- Register, sign in, sign out; roles are student, staff and admin
- Report a lost or found item, browse, search and filter by keyword, category, location, type
  and status; a report whose category is `Other` also stores a free-text item type (e.g.
  "Laptop") that is shown instead of "Other", searched by keyword, and grouped under `Other`
  in the category filter
- Photos: attach up to four photos to a report, shown as a thumbnail on the board and as a
  gallery on the item page; photos can be added or removed while editing
- Post view: clicking any card on the board opens a post-style popup with the reporter, every
  photo, the full description and the claim activity, plus a button through to the full report
- Edit and delete your own reports (admins can edit and delete anything)
- Claims: the owner can attach up to five verification questions, each with a private expected
  answer; the claimant answers every one, the owner or an admin compares each answer against
  the stored one — with a per-question match/mismatch hint — and approves or rejects it,
  approving moves the item to `claimed` and rejects the other pending claims. Questions are
  locked once a claim exists, because the claimant already answered the current ones
- Trust & safety, so a finder and an owner can talk without scammers getting in:
  - the questions are public, but the expected answers are only ever rendered in the
    owner/admin claim review, so they cannot be copied from the page
  - every claim carries a private in-app message thread; the claimant, the owner and the
    admins see it, nobody else, and no phone number is ever exposed
  - "Report this listing" and "Report this claim" send a reason to the admins, who triage
    open reports in a queue on `/admin` and mark them reviewed
  - a floating shield button on every item page opens the safety reminders (never asked for
    money, keep chat in the app, hand over in a public campus place) once per browser
    session, with short hints repeated inline where the user is about to act — instead of a
    banner that pushed the content down on every visit
- Status history: every status change is written to `status_log` and shown on the item page
- Possible matches: viewing an item lists opposite-type reports with the same category and a
  matching colour or location
- Admin page: review open reports, create/delete categories and locations (blocked while in
  use) and manage users (change role, delete when no items or claims are attached)

## Validation and security

- Every form is validated on the server with `zod`; errors are shown under the field that
  failed, and the entered values are echoed back in the action result so a failed submit
  redraws the form with everything the user typed still in place — the report form keeps its
  selects, photos, radio buttons and question rows after React resets the form post-action
- Input is trimmed and stripped of control characters before validation
- Photos are checked on the server before anything is saved: at most four, 3 MB each, and the
  bytes must be a complete JPEG, PNG, WebP or GIF (header and trailer), so a renamed script or
  a truncated file is refused with an error under the field
- Photos are stored under `db/uploads/<item_id>/` with a fresh generated name — the name the
  user uploaded is never used, so nothing can escape that folder; the folder is removed with
  its item
- All SQL uses `?` placeholders; no string-built SQL anywhere
- Passwords are hashed with bcrypt and never stored or logged in plain text
- Sessions are JWTs signed with `jose`, kept in an `httpOnly`, `sameSite=lax` cookie
- Authentication, role and ownership are checked inside every server action, not only in the UI
- Message threads re-check membership server-side: only the claimant, the item owner and
  admins can read or post to a conversation, and only through the action that enforces it
- Reports cannot target your own listing or your own claim, and one open report per person
  per target keeps the admin queue readable
