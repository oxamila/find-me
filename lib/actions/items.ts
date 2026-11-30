"use server";

import { redirect } from "next/navigation";
import { requireUser } from "../auth";
import {
  addPhoto,
  getClaimsForItem,
  getItem,
  getPhotos,
  photoFileNames,
  removePhoto,
} from "../data";
import { db } from "../db";
import { readPhotos, removePhotoDir, removePhotoFile, savePhotos } from "../images";
import { MAX_PHOTOS } from "../photos";
import {
  idField,
  itemSchema,
  parse,
  questionPairSchema,
  statusField,
} from "../schemas";
import { paragraph, singleLine } from "../sanitize";
import { applyStatus } from "../status";
import { OTHER_LOCATION } from "../constants";
import type { ActionState } from "../types";

// Max verification questions per item (mirrored as literal 5s in item-form).
const MAX_QUESTIONS = 5;

function readId(formData: FormData, name: string): number | null {
  const result = parse(idField("item"), singleLine(formData.get(name)));
  return result.ok ? result.data : null;
}

function categoryName(id: number): string | null {
  const row = db
    .prepare("SELECT category_name FROM categories WHERE category_id = ?")
    .get(id) as { category_name: string } | undefined;
  return row?.category_name ?? null;
}

function locationExists(id: number): boolean {
  return Boolean(
    db.prepare("SELECT 1 FROM locations WHERE location_id = ?").get(id),
  );
}

// The location is either an existing id or the form's "Other" sentinel with a
// typed place. The typed place becomes a real location row (reused by name),
// so filters, the admin page and every detail view keep working with a normal
// id. Runs only after all other validation passed, so a failed submit never
// leaves a stray location behind.
function resolveLocation(
  locationId: string,
  otherPlace: string,
): { ok: true; id: number } | { ok: false; errors: Record<string, string> } {
  if (locationId !== OTHER_LOCATION) {
    const id = Number(locationId);
    if (!locationExists(id)) {
      return { ok: false, errors: { locationId: "Choose an existing location" } };
    }
    return { ok: true, id };
  }
  if (otherPlace.length < 3 || otherPlace.length > 40) {
    return {
      ok: false,
      errors: {
        otherLocation:
          'Say where it is, 3 to 40 characters (e.g. "Behind the science block")',
      },
    };
  }
  const existing = db
    .prepare(
      "SELECT location_id FROM locations WHERE location_name = ? COLLATE NOCASE",
    )
    .get(otherPlace) as { location_id: number } | undefined;
  if (existing) return { ok: true, id: existing.location_id };
  const info = db
    .prepare("INSERT INTO locations (location_name) VALUES (?)")
    .run(otherPlace);
  return { ok: true, id: Number(info.lastInsertRowid) };
}

// The form posts repeated name="question" / name="expectedAnswer" inputs as a
// list of pairs. Rows left entirely empty are ignored; every other row must
// pass questionPairSchema, and failures get indexed keys (question-0, answer-1,
// ...) so each row shows its own message.
function readQuestions(formData: FormData): {
  raw: { question: string; expectedAnswer: string }[];
  pairs: { question: string; expectedAnswer: string }[];
  errors: Record<string, string>;
} {
  const questions = formData.getAll("question").map((v) => singleLine(v));
  const answers = formData.getAll("expectedAnswer").map((v) => singleLine(v));
  const count = Math.max(questions.length, answers.length);

  const raw: { question: string; expectedAnswer: string }[] = [];
  const pairs: typeof raw = [];
  const errors: Record<string, string> = {};

  if (count > MAX_QUESTIONS) {
    errors._ = `An item can have at most ${MAX_QUESTIONS} verification questions`;
  }

  for (let i = 0; i < count && i < MAX_QUESTIONS; i++) {
    const entry = {
      question: questions[i] ?? "",
      expectedAnswer: answers[i] ?? "",
    };
    raw.push(entry);
    if (entry.question === "" && entry.expectedAnswer === "") continue;

    const result = parse(questionPairSchema, entry);
    if (!result.ok) {
      if (result.errors.question) errors[`question-${i}`] = result.errors.question;
      if (result.errors.expectedAnswer) {
        errors[`answer-${i}`] = result.errors.expectedAnswer;
      }
      continue;
    }
    pairs.push(result.data);
  }

  return { raw, pairs, errors };
}

// "Other" categories must say what the item actually is (e.g. "Laptop");
// every other category stores NULL so the free text never leaks elsewhere.
function resolveOtherType(
  categoryId: number,
  otherType: string,
):
  | { ok: true; value: string | null }
  | { ok: false; error: Record<string, string> } {
  const name = categoryName(categoryId);
  if (name === null) {
    return { ok: false, error: { categoryId: "Choose an existing category" } };
  }
  if (name !== "Other") return { ok: true, value: null };
  if (otherType.trim().length < 3) {
    return {
      ok: false,
      error: { otherType: 'Say what kind of item this is (e.g. "Laptop")' },
    };
  }
  return { ok: true, value: otherType.trim() };
}

export async function createItem(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const input = {
    title: singleLine(formData.get("title")),
    description: paragraph(formData.get("description")),
    color: singleLine(formData.get("color")),
    reportType: singleLine(formData.get("reportType")),
    dateReported: singleLine(formData.get("dateReported")),
    timeReported: singleLine(formData.get("timeReported")),
    categoryId: singleLine(formData.get("categoryId")),
    locationId: singleLine(formData.get("locationId")),
    otherType: singleLine(formData.get("otherType")),
    otherLocation: singleLine(formData.get("otherLocation")),
  };
  const { raw: questions, pairs, errors: questionErrors } = readQuestions(formData);
  // Questions ride along in values (JSON) so a failed submit redisplaysthem.
  const values = { ...input, questions: JSON.stringify(questions) };

  const result = parse(itemSchema, input);
  if (!result.ok) return { errors: result.errors, values };

  const { categoryId, locationId } = result.data;
  const other = resolveOtherType(categoryId, input.otherType);
  if (!other.ok) return { errors: other.error, values };
  if (Object.keys(questionErrors).length > 0) {
    return { errors: questionErrors, values };
  }

  const photos = await readPhotos(formData.getAll("photos"));
  if (!photos.ok) return { errors: { photos: photos.error }, values };

  // Last, because "Other" may insert a location row (see resolveLocation).
  const place = resolveLocation(locationId, input.otherLocation);
  if (!place.ok) return { errors: place.errors, values };

  const insertItem = db.prepare(
    `INSERT INTO items (title, description, color, report_type, date_reported,
                        time_reported, category_id, location_id, reported_by,
                        other_type)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertQuestion = db.prepare(
    `INSERT INTO item_questions (item_id, question, expected_answer)
     VALUES (?, ?, ?)`,
  );
  const logStatus = db.prepare(
    "INSERT INTO status_log (item_id, old_status, new_status) VALUES (?, NULL, 'open')",
  );

  const itemId = Number(
    db.transaction(() => {
      const info = insertItem.run(
        result.data.title,
        result.data.description,
        result.data.color,
        result.data.reportType,
        result.data.dateReported,
        result.data.timeReported || null,
        categoryId,
        place.id,
        user.userId,
        other.value,
      );
      const id = Number(info.lastInsertRowid);
      logStatus.run(id);
      for (const pair of pairs) {
        insertQuestion.run(id, pair.question, pair.expectedAnswer);
      }
      return id;
    })(),
  );

  if (photos.files.length > 0) {
    try {
      for (const fileName of savePhotos(itemId, photos.files)) addPhoto(itemId, fileName);
    } catch {
      redirect(`/items/${itemId}?error=The report was saved but the photos could not be stored`);
    }
  }

  redirect(`/items/${itemId}?notice=Your report has been saved`);
}

export async function updateItem(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const itemId = readId(formData, "itemId");
  if (!itemId) redirect("/items?error=That item does not exist");

  const item = getItem(itemId);
  if (!item) redirect("/items?error=That item does not exist");
  if (user.role !== "admin" && item.reporterId !== user.userId) {
    redirect(`/items/${itemId}?error=Only the person who reported this item can edit it`);
  }

  const input = {
    title: singleLine(formData.get("title")),
    description: paragraph(formData.get("description")),
    color: singleLine(formData.get("color")),
    reportType: singleLine(formData.get("reportType")),
    dateReported: singleLine(formData.get("dateReported")),
    timeReported: singleLine(formData.get("timeReported")),
    categoryId: singleLine(formData.get("categoryId")),
    locationId: singleLine(formData.get("locationId")),
    otherType: singleLine(formData.get("otherType")),
    otherLocation: singleLine(formData.get("otherLocation")),
  };
  const { raw: questions, pairs, errors: questionErrors } = readQuestions(formData);
  const values = { ...input, questions: JSON.stringify(questions) };

  const result = parse(itemSchema, input);
  if (!result.ok) return { errors: result.errors, values };

  const { categoryId, locationId } = result.data;
  const other = resolveOtherType(categoryId, input.otherType);
  if (!other.ok) return { errors: other.error, values };
  if (Object.keys(questionErrors).length > 0) {
    return { errors: questionErrors, values };
  }

  const photos = await readPhotos(formData.getAll("photos"));
  if (!photos.ok) return { errors: { photos: photos.error }, values };

  const existing = getPhotos(itemId);
  const requested = formData
    .getAll("removePhoto")
    .map((value) => String(value))
    .filter((value) => /^\d{1,9}$/.test(value))
    .map(Number);
  const removing = existing.filter((photo) => requested.includes(photo.imageId));

  if (existing.length - removing.length + photos.files.length > MAX_PHOTOS) {
    return {
      errors: { photos: `An item can have at most ${MAX_PHOTOS} photos.` },
      values,
    };
  }

  // Questions are immutable once someone has claimed: the claimant answered
  // the old ones and swapping them mid-review would make the answers
  // meaningless. The edit form hides the section; this guards the server too.
  const hasClaims = getClaimsForItem(itemId).length > 0;

  // Last, because "Other" may insert a location row (see resolveLocation).
  const place = resolveLocation(locationId, input.otherLocation);
  if (!place.ok) return { errors: place.errors, values };

  const updateStatement = db.prepare(
    `UPDATE items
     SET title = ?, description = ?, color = ?, report_type = ?, date_reported = ?,
         time_reported = ?, category_id = ?, location_id = ?, other_type = ?
     WHERE item_id = ?`,
  );
  const deleteQuestions = db.prepare(
    "DELETE FROM item_questions WHERE item_id = ?",
  );
  const insertQuestion = db.prepare(
    `INSERT INTO item_questions (item_id, question, expected_answer)
     VALUES (?, ?, ?)`,
  );

  db.transaction(() => {
    updateStatement.run(
      result.data.title,
      result.data.description,
      result.data.color,
      result.data.reportType,
      result.data.dateReported,
      result.data.timeReported || null,
      categoryId,
      place.id,
      other.value,
      itemId,
    );
    if (!hasClaims) {
      deleteQuestions.run(itemId);
      for (const pair of pairs) {
        insertQuestion.run(itemId, pair.question, pair.expectedAnswer);
      }
    }
  })();

  for (const photo of removing) {
    if (removePhoto(itemId, photo.imageId)) removePhotoFile(itemId, photo.fileName);
  }

  if (photos.files.length > 0) {
    try {
      for (const fileName of savePhotos(itemId, photos.files)) addPhoto(itemId, fileName);
    } catch {
      redirect(`/items/${itemId}?error=Changes were saved but the new photos could not be stored`);
    }
  }

  redirect(
    hasClaims
      ? `/items/${itemId}?notice=Changes saved (verification questions were kept because claims already exist)`
      : `/items/${itemId}?notice=Changes saved`,
  );
}

export async function deleteItem(formData: FormData): Promise<void> {
  const user = await requireUser();
  const itemId = readId(formData, "itemId");
  if (!itemId) redirect("/items?error=That item does not exist");

  const item = getItem(itemId);
  if (!item) redirect("/items?error=That item does not exist");
  if (user.role !== "admin" && item.reporterId !== user.userId) {
    redirect(`/items/${itemId}?error=Only the person who reported this item can delete it`);
  }

  const files = photoFileNames(itemId);
  db.prepare("DELETE FROM items WHERE item_id = ?").run(itemId);
  for (const fileName of files) removePhotoFile(itemId, fileName);
  removePhotoDir(itemId);
  redirect("/items?notice=Item deleted");
}

// Every status change is recorded so the item page can show its history.
export async function changeItemStatus(formData: FormData): Promise<void> {
  const user = await requireUser();
  const itemId = readId(formData, "itemId");
  const status = parse(statusField, singleLine(formData.get("status")));
  if (!itemId || !status.ok) redirect("/items?error=That request is not valid");

  const item = getItem(itemId);
  if (!item) redirect("/items?error=That item does not exist");
  if (user.role !== "admin" && item.reporterId !== user.userId) {
    redirect(`/items/${itemId}?error=Only the person who reported this item can change its status`);
  }
  if (item.status === status.data) {
    redirect(`/items/${itemId}?notice=Status is already ${status.data}`);
  }

  applyStatus(itemId, item.status, status.data);
  redirect(`/items/${itemId}?notice=Status updated to ${status.data}`);
}
