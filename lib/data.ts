import { db } from "./db";
import type { StoredPhoto } from "./photos";
import type { ClaimStatus, ItemStatus, ReportType, Role } from "./types";

export type Category = { id: number; name: string };
export type Place = { id: number; name: string };

export type ItemSummary = {
  id: number;
  title: string;
  description: string;
  color: string;
  reportType: ReportType;
  status: ItemStatus;
  dateReported: string;
  // Time of day the item was lost/found (HH:MM), null when not given.
  timeReported: string | null;
  categoryName: string;
  // Free-text type ("Laptop") when categoryName is "Other", else null.
  otherType: string | null;
  locationName: string;
  reporterId: number;
  reporterName: string;
  photos: StoredPhoto[];
  claimCount: number;
};

export type ItemDetail = ItemSummary & {
  categoryId: number;
  locationId: number;
};

// One verification question of an item (public part only — expectedAnswer is
// fetched separately for the owner/admin claim review).
export type ItemQuestion = {
  questionId: number;
  question: string;
  expectedAnswer?: string;
};

// One answer inside a claim. questionId is null for the general proof answer
// of an item that has no verification questions.
export type ClaimAnswer = {
  questionId: number | null;
  question: string | null;
  answer: string;
};

export type StatusLogEntry = {
  logId: number;
  oldStatus: ItemStatus | null;
  newStatus: ItemStatus;
  changedAt: string;
};

export type ClaimRow = {
  claimId: number;
  itemId: number;
  claimantId: number;
  claimantName: string;
  answers: ClaimAnswer[];
  claimStatus: ClaimStatus;
  claimDate: string;
};

export type MessageRow = {
  messageId: number;
  claimId: number;
  senderId: number;
  senderName: string;
  body: string;
  sentAt: string;
};

export type FlagRow = {
  flagId: number;
  itemId: number;
  itemTitle: string;
  claimId: number | null;
  claimantName: string | null;
  reporterName: string;
  reason: string;
  status: "open" | "reviewed";
  createdAt: string;
};

export type UserRow = {
  userId: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
  itemCount: number;
  claimCount: number;
};

export type ItemFilters = {
  q?: string;
  categoryId?: number | null;
  locationId?: number | null;
  reportType?: ReportType | null;
  status?: ItemStatus | null;
  reporterId?: number | null;
  limit?: number;
};

const ITEM_SELECT = `
  SELECT i.item_id, i.title, i.color, i.report_type, i.status, i.date_reported,
         i.time_reported, i.category_id, i.location_id, i.reported_by,
         i.description, i.other_type,
         c.category_name, l.location_name, u.full_name AS reporter_name
  FROM items i
  JOIN categories c ON c.category_id = i.category_id
  JOIN locations l ON l.location_id = i.location_id
  JOIN users u ON u.user_id = i.reported_by`;

function toSummary(row: Record<string, unknown>): ItemSummary {
  return {
    id: row.item_id as number,
    title: row.title as string,
    description: row.description as string,
    color: row.color as string,
    reportType: row.report_type as ReportType,
    status: row.status as ItemStatus,
    dateReported: row.date_reported as string,
    timeReported: (row.time_reported as string | null) ?? null,
    categoryName: row.category_name as string,
    otherType: (row.other_type as string | null) ?? null,
    locationName: row.location_name as string,
    reporterId: row.reported_by as number,
    reporterName: row.reporter_name as string,
    photos: [],
    claimCount: 0,
  };
}

function toDetail(row: Record<string, unknown>): ItemDetail {
  return {
    ...toSummary(row),
    description: row.description as string,
    categoryId: row.category_id as number,
    locationId: row.location_id as number,
  };
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

// One query per listing gives every photo of every card.
function attachPhotos(items: ItemSummary[]): void {
  if (items.length === 0) return;
  const ids = items.map((item) => item.id);
  const rows = db
    .prepare(
      `SELECT item_id, image_id, file_name
       FROM item_images
       WHERE item_id IN (${ids.map(() => "?").join(", ")})
       ORDER BY image_id`,
    )
    .all(...ids) as Record<string, unknown>[];

  const byItem = new Map<number, StoredPhoto[]>();
  for (const row of rows) {
    const itemId = row.item_id as number;
    const photos = byItem.get(itemId) ?? [];
    photos.push({ imageId: row.image_id as number, fileName: row.file_name as string });
    byItem.set(itemId, photos);
  }

  for (const item of items) item.photos = byItem.get(item.id) ?? [];
}

// How many people have already claimed each item, without a query per card.
function attachClaimCounts(items: ItemSummary[]): void {
  if (items.length === 0) return;
  const ids = items.map((item) => item.id);
  const rows = db
    .prepare(
      `SELECT item_id, COUNT(*) AS count
       FROM claims
       WHERE item_id IN (${ids.map(() => "?").join(", ")})
       GROUP BY item_id`,
    )
    .all(...ids) as { item_id: number; count: number }[];

  const counts = new Map(rows.map((row) => [row.item_id, row.count]));
  for (const item of items) item.claimCount = counts.get(item.id) ?? 0;
}

function attachExtra(items: ItemSummary[]): void {
  attachPhotos(items);
  attachClaimCounts(items);
}

export function listItems(filters: ItemFilters = {}): ItemSummary[] {
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (filters.q) {
    const pattern = `%${escapeLike(filters.q.toLowerCase())}%`;
    where.push(
      `(lower(i.title) LIKE ? ESCAPE '\\' OR lower(i.description) LIKE ? ESCAPE '\\'
        OR lower(i.color) LIKE ? ESCAPE '\\' OR lower(COALESCE(i.other_type, '')) LIKE ? ESCAPE '\\')`,
    );
    params.push(pattern, pattern, pattern, pattern);
  }
  if (filters.categoryId) {
    where.push("i.category_id = ?");
    params.push(filters.categoryId);
  }
  if (filters.locationId) {
    where.push("i.location_id = ?");
    params.push(filters.locationId);
  }
  if (filters.reportType) {
    where.push("i.report_type = ?");
    params.push(filters.reportType);
  }
  if (filters.status) {
    where.push("i.status = ?");
    params.push(filters.status);
  }
  if (filters.reporterId) {
    where.push("i.reported_by = ?");
    params.push(filters.reporterId);
  }

  const sql = `${ITEM_SELECT}
    ${where.length > 0 ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY i.date_reported DESC, i.item_id DESC
    LIMIT ?`;
  params.push(filters.limit ?? 200);

  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  const items = rows.map(toSummary);
  attachExtra(items);
  return items;
}

export function getItem(itemId: number): ItemDetail | null {
  const row = db.prepare(`${ITEM_SELECT} WHERE i.item_id = ?`).get(itemId) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;

  const item = toDetail(row);
  attachExtra([item]);
  return item;
}

export function listCategories(): Category[] {
  const rows = db
    .prepare("SELECT category_id, category_name FROM categories ORDER BY category_name")
    .all() as { category_id: number; category_name: string }[];

  return rows.map((row) => ({ id: row.category_id, name: row.category_name }));
}

export function listLocations(): Place[] {
  const rows = db
    .prepare("SELECT location_id, location_name FROM locations ORDER BY location_name")
    .all() as { location_id: number; location_name: string }[];

  return rows.map((row) => ({ id: row.location_id, name: row.location_name }));
}

export function getStatusLog(itemId: number): StatusLogEntry[] {
  const rows = db
    .prepare(
      "SELECT log_id, old_status, new_status, changed_at FROM status_log WHERE item_id = ? ORDER BY log_id DESC",
    )
    .all(itemId) as Record<string, unknown>[];

  return rows.map((row) => ({
    logId: row.log_id as number,
    oldStatus: row.old_status as ItemStatus | null,
    newStatus: row.new_status as ItemStatus,
    changedAt: row.changed_at as string,
  }));
}

// Verification questions of one item. withAnswers is for the owner/admin claim
// review only — public callers must never receive the expected answers.
export function getQuestionsForItem(
  itemId: number,
  withAnswers = false,
): ItemQuestion[] {
  const rows = db
    .prepare(
      `SELECT question_id, question${withAnswers ? ", expected_answer" : ""}
       FROM item_questions
       WHERE item_id = ?
       ORDER BY question_id`,
    )
    .all(itemId) as Record<string, unknown>[];

  return rows.map((row) => ({
    questionId: row.question_id as number,
    question: row.question as string,
    ...(withAnswers ? { expectedAnswer: row.expected_answer as string } : {}),
  }));
}

// Every claim of an item with its per-question answers (one batch query per
// claim list). question_id null = the general proof answer.
export function getClaimsForItem(itemId: number): ClaimRow[] {
  const rows = db
    .prepare(
      `SELECT c.claim_id, c.item_id, c.claimant_id, c.claim_status,
              c.claim_date, u.full_name AS claimant_name,
              a.question_id, a.answer, q.question
       FROM claims c
       JOIN users u ON u.user_id = c.claimant_id
       LEFT JOIN claim_answers a ON a.claim_id = c.claim_id
       LEFT JOIN item_questions q ON q.question_id = a.question_id
       WHERE c.item_id = ?
       ORDER BY c.claim_id DESC, a.answer_id`,
    )
    .all(itemId) as Record<string, unknown>[];

  const claims = new Map<number, ClaimRow>();
  for (const row of rows) {
    const claimId = row.claim_id as number;
    let claim = claims.get(claimId);
    if (!claim) {
      claim = {
        claimId,
        itemId: row.item_id as number,
        claimantId: row.claimant_id as number,
        claimantName: row.claimant_name as string,
        answers: [],
        claimStatus: row.claim_status as ClaimStatus,
        claimDate: row.claim_date as string,
      };
      claims.set(claimId, claim);
    }
    if (row.answer !== null && row.answer !== undefined) {
      claim.answers.push({
        questionId: (row.question_id as number | null) ?? null,
        question: (row.question as string | null) ?? null,
        answer: row.answer as string,
      });
    }
  }
  return [...claims.values()];
}

// One query per claim-list gives the whole conversation for every claim shown.
export function attachMessages(claims: ClaimRow[]): Map<number, MessageRow[]> {
  const threads = new Map<number, MessageRow[]>();
  if (claims.length === 0) return threads;

  const ids = claims.map((claim) => claim.claimId);
  const rows = db
    .prepare(
      `SELECT m.message_id, m.claim_id, m.sender_id, m.body, m.sent_at,
              u.full_name AS sender_name
       FROM messages m
       JOIN users u ON u.user_id = m.sender_id
       WHERE m.claim_id IN (${ids.map(() => "?").join(", ")})
       ORDER BY m.message_id`,
    )
    .all(...ids) as Record<string, unknown>[];

  for (const row of rows) {
    const claimId = row.claim_id as number;
    const thread = threads.get(claimId) ?? [];
    thread.push({
      messageId: row.message_id as number,
      claimId,
      senderId: row.sender_id as number,
      senderName: row.sender_name as string,
      body: row.body as string,
      sentAt: row.sent_at as string,
    });
    threads.set(claimId, thread);
  }
  return threads;
}

export function getMessagesForClaim(claimId: number): MessageRow[] {
  const rows = db
    .prepare(
      `SELECT m.message_id, m.claim_id, m.sender_id, m.body, m.sent_at,
              u.full_name AS sender_name
       FROM messages m
       JOIN users u ON u.user_id = m.sender_id
       WHERE m.claim_id = ?
       ORDER BY m.message_id`,
    )
    .all(claimId) as Record<string, unknown>[];

  return rows.map((row) => ({
    messageId: row.message_id as number,
    claimId: row.claim_id as number,
    senderId: row.sender_id as number,
    senderName: row.sender_name as string,
    body: row.body as string,
    sentAt: row.sent_at as string,
  }));
}

export function listFlags(status?: "open" | "reviewed"): FlagRow[] {
  const rows = db
    .prepare(
      `SELECT f.flag_id, f.item_id, f.claim_id, f.reason, f.status, f.created_at,
              i.title AS item_title,
              u.full_name AS reporter_name,
              c.claimant_id, cu.full_name AS claimant_name
       FROM flags f
       JOIN items i ON i.item_id = f.item_id
       JOIN users u ON u.user_id = f.reporter_id
       LEFT JOIN claims c ON c.claim_id = f.claim_id
       LEFT JOIN users cu ON cu.user_id = c.claimant_id
       ${status ? "WHERE f.status = ?" : ""}
       ORDER BY (f.status = 'open') DESC, f.flag_id DESC`,
    )
    .all(...(status ? [status] : [])) as Record<string, unknown>[];

  return rows.map((row) => ({
    flagId: row.flag_id as number,
    itemId: row.item_id as number,
    itemTitle: row.item_title as string,
    claimId: (row.claim_id as number | null) ?? null,
    claimantName: (row.claimant_name as string | null) ?? null,
    reporterName: row.reporter_name as string,
    reason: row.reason as string,
    status: row.status as "open" | "reviewed",
    createdAt: row.created_at as string,
  }));
}

// Opposite report type, same category, and the same colour or the same place.
export function findMatches(item: ItemDetail, limit = 4): ItemSummary[] {
  const opposite: ReportType = item.reportType === "lost" ? "found" : "lost";
  const rows = db
    .prepare(`${ITEM_SELECT}
      WHERE i.report_type = ?
        AND i.item_id <> ?
        AND i.category_id = ?
        AND (lower(i.color) = lower(?) OR i.location_id = ?)
      ORDER BY (i.status = 'open') DESC, i.date_reported DESC
      LIMIT ?`)
    .all(opposite, item.id, item.categoryId, item.color, item.locationId, limit) as Record<
    string,
    unknown
  >[];

  const matches = rows.map(toSummary);
  attachExtra(matches);
  return matches;
}

export function getPhotos(itemId: number): StoredPhoto[] {
  const rows = db
    .prepare(
      "SELECT image_id, file_name FROM item_images WHERE item_id = ? ORDER BY image_id",
    )
    .all(itemId) as Record<string, unknown>[];

  return rows.map((row) => ({
    imageId: row.image_id as number,
    fileName: row.file_name as string,
  }));
}

export function addPhoto(itemId: number, fileName: string): void {
  db.prepare("INSERT INTO item_images (item_id, file_name) VALUES (?, ?)").run(
    itemId,
    fileName,
  );
}

export function photoFileNames(itemId: number): string[] {
  const rows = db
    .prepare("SELECT file_name FROM item_images WHERE item_id = ? ORDER BY image_id")
    .all(itemId) as { file_name: string }[];
  return rows.map((row) => row.file_name);
}

// Only removes a row that really belongs to that item.
export function removePhoto(itemId: number, imageId: number): StoredPhoto | null {
  const row = db
    .prepare("SELECT image_id, file_name FROM item_images WHERE image_id = ? AND item_id = ?")
    .get(imageId, itemId) as { image_id: number; file_name: string } | undefined;
  if (!row) return null;

  db.prepare("DELETE FROM item_images WHERE image_id = ?").run(imageId);
  return { imageId: row.image_id, fileName: row.file_name };
}

export function getCounts(): { total: number; lost: number; found: number; open: number } {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN report_type = 'lost' THEN 1 ELSE 0 END) AS lost,
              SUM(CASE WHEN report_type = 'found' THEN 1 ELSE 0 END) AS found,
              SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open
       FROM items`,
    )
    .get() as Record<string, number>;

  return {
    total: row.total ?? 0,
    lost: row.lost ?? 0,
    found: row.found ?? 0,
    open: row.open ?? 0,
  };
}

export function listMyClaims(userId: number) {
  const rows = db
    .prepare(
      `SELECT c.claim_id, c.claim_status, c.claim_date,
              i.item_id, i.title, i.report_type, i.status AS item_status
       FROM claims c
       JOIN items i ON i.item_id = c.item_id
       WHERE c.claimant_id = ?
       ORDER BY c.claim_id DESC`,
    )
    .all(userId) as Record<string, unknown>[];

  return rows.map((row) => ({
    claimId: row.claim_id as number,
    itemId: row.item_id as number,
    title: row.title as string,
    reportType: row.report_type as ReportType,
    itemStatus: row.item_status as ItemStatus,
    claimStatus: row.claim_status as ClaimStatus,
    claimDate: row.claim_date as string,
  }));
}

export function listUsers(): UserRow[] {
  const rows = db
    .prepare(
      `SELECT u.user_id, u.full_name, u.email, u.phone, u.role,
              (SELECT COUNT(*) FROM items i WHERE i.reported_by = u.user_id) AS item_count,
              (SELECT COUNT(*) FROM claims c WHERE c.claimant_id = u.user_id) AS claim_count
       FROM users u
       ORDER BY u.user_id`,
    )
    .all() as Record<string, unknown>[];

  return rows.map((row) => ({
    userId: row.user_id as number,
    fullName: row.full_name as string,
    email: row.email as string,
    phone: (row.phone as string | null) ?? null,
    role: row.role as Role,
    itemCount: row.item_count as number,
    claimCount: row.claim_count as number,
  }));
}

export function countUsage(table: "categories" | "locations", id: number): number {
  const column = table === "categories" ? "category_id" : "location_id";
  const row = db
    .prepare(`SELECT COUNT(*) AS count FROM items WHERE ${column} = ?`)
    .get(id) as { count: number };
  return row.count;
}

export function countOtherAdmins(userId: number): number {
  const row = db
    .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND user_id <> ?")
    .get(userId) as { count: number };
  return row.count;
}
