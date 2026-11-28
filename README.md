# find-me — Lost & Found Campus Board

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
and one admin account. To start over, stop the server, delete `db/campus.db` and
`db/uploads/` and run the app again.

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

Seven tables, normalised to third normal form.

| Table | Purpose |
| --- | --- |
| `users` | Accounts: name, unique email, phone, role (student/staff/admin), bcrypt password hash |
| `categories` | Item categories, names are unique |
| `locations` | Campus locations, names are unique |
| `items` | Lost/found reports with a status, colour, date and foreign keys to category, location and reporter |
| `claims` | A user's claim on an item with a verification answer and a pending/approved/rejected state |
| `status_log` | One row per status change of an item (old status, new status, timestamp) |
| `item_images` | One row per photo of an item, pointing at the generated file name on disk |

**Why 3NF:** every non-key column depends on the key, the whole key and nothing but the key.
There are no repeating groups, and no transitive dependencies: an item stores `category_id`
and `location_id` rather than the category or location name, so names are stored exactly once
in their own tables; the reporter's details are never copied onto an item or a claim, only
referenced through `reported_by` / `claimant_id`. `status_log` records real transitions only,
so nothing derived (such as "days since reported") is stored. `item_images` stores only which
file belongs to which item — the photo bytes live on disk, so no query ever drags binary data
through the application. Candidate keys are enforced: `users.email`,
`categories.category_name`, `locations.location_name` and `item_images.file_name` are unique.

### Relationships (ER diagram)

```text
users 1 ──────────< items >────────── 1 categories
  │                  │
  │                  ├─────────────── 1 locations
  │                  │
  │                  ├───────────────< status_log
  │                  │
  │                  └───────────────< item_images
  │
  └─────────< claims >────────────── 1 items
```

- `users.user_id` → `items.reported_by` (a user reports many items)
- `categories.category_id` → `items.category_id` (a category groups many items)
- `locations.location_id` → `items.location_id` (a location covers many items)
- `items.item_id` → `claims.item_id`, `status_log.item_id`, `item_images.item_id`
  (all three delete with their item, `ON DELETE CASCADE`)
- `users.user_id` → `claims.claimant_id` (a user can file several claims)

Deleting a category or location that is still used by an item is blocked, so the board never
points at a missing value.

## Features

- Register, sign in, sign out; roles are student, staff and admin
- Report a lost or found item, browse, search and filter by keyword, category, location, type
  and status
- Photos: attach up to four photos to a report, shown as a thumbnail on the board and as a
  gallery on the item page; photos can be added or removed while editing
- Post view: clicking any card on the board opens a post-style popup with the reporter, every
  photo, the full description and the claim activity, plus a button through to the full report
- Edit and delete your own reports (admins can edit and delete anything)
- Claims: a claimant answers a verification question, the owner or an admin approves or
  rejects it, approving moves the item to `claimed` and rejects the other pending claims
- Status history: every status change is written to `status_log` and shown on the item page
- Possible matches: viewing an item lists opposite-type reports with the same category and a
  matching colour or location
- Admin page: create/delete categories and locations (blocked while in use) and manage users
  (change role, delete when no items or claims are attached)

## Validation and security

- Every form is validated on the server with `zod`; errors are shown under the field that
  failed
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
