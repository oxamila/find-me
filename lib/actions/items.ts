"use server";

import { redirect } from "next/navigation";
import { requireUser } from "../auth";
import { getItem } from "../data";
import { db } from "../db";
import { idField, itemSchema, parse, statusField } from "../schemas";
import { paragraph, singleLine } from "../sanitize";
import { applyStatus } from "../status";
import type { ActionState } from "../types";

function readId(formData: FormData, name: string): number | null {
  const result = parse(idField("item"), singleLine(formData.get(name)));
  return result.ok ? result.data : null;
}

function exists(table: "categories" | "locations", id: number): boolean {
  return Boolean(db.prepare(`SELECT 1 FROM ${table} WHERE ${table === "categories" ? "category_id" : "location_id"} = ?`).get(id));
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
    categoryId: singleLine(formData.get("categoryId")),
    locationId: singleLine(formData.get("locationId")),
  };

  const result = parse(itemSchema, input);
  if (!result.ok) return { errors: result.errors, values: input };

  const { categoryId, locationId } = result.data;
  if (!exists("categories", categoryId)) {
    return { errors: { categoryId: "Choose an existing category" }, values: input };
  }
  if (!exists("locations", locationId)) {
    return { errors: { locationId: "Choose an existing location" }, values: input };
  }

  const info = db
    .prepare(
      `INSERT INTO items (title, description, color, report_type, date_reported, category_id, location_id, reported_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      result.data.title,
      result.data.description,
      result.data.color,
      result.data.reportType,
      result.data.dateReported,
      categoryId,
      locationId,
      user.userId,
    );

  const itemId = Number(info.lastInsertRowid);
  db.prepare(
    "INSERT INTO status_log (item_id, old_status, new_status) VALUES (?, NULL, 'open')",
  ).run(itemId);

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
    categoryId: singleLine(formData.get("categoryId")),
    locationId: singleLine(formData.get("locationId")),
  };

  const result = parse(itemSchema, input);
  if (!result.ok) return { errors: result.errors, values: input };

  const { categoryId, locationId } = result.data;
  if (!exists("categories", categoryId)) {
    return { errors: { categoryId: "Choose an existing category" }, values: input };
  }
  if (!exists("locations", locationId)) {
    return { errors: { locationId: "Choose an existing location" }, values: input };
  }

  db.prepare(
    `UPDATE items
     SET title = ?, description = ?, color = ?, report_type = ?, date_reported = ?,
         category_id = ?, location_id = ?
     WHERE item_id = ?`,
  ).run(
    result.data.title,
    result.data.description,
    result.data.color,
    result.data.reportType,
    result.data.dateReported,
    categoryId,
    locationId,
    itemId,
  );

  redirect(`/items/${itemId}?notice=Changes saved`);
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

  db.prepare("DELETE FROM items WHERE item_id = ?").run(itemId);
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
