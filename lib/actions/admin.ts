"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "../auth";
import { countOtherAdmins, countUsage } from "../data";
import { db } from "../db";
import { idField, nameField, parse, roleField } from "../schemas";
import { singleLine } from "../sanitize";
import type { ActionState } from "../types";

function adminError(message: string): string {
  return `/admin?error=${encodeURIComponent(message)}`;
}

export async function createCategory(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const input = { name: singleLine(formData.get("name")) };
  const result = parse(nameField, input);
  if (!result.ok) return { errors: result.errors, values: input };

  try {
    db.prepare("INSERT INTO categories (category_name) VALUES (?)").run(result.data);
  } catch {
    return { errors: { name: "That category already exists" }, values: input };
  }

  redirect("/admin?notice=Category added");
}

export async function deleteCategory(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = parse(idField("category"), singleLine(formData.get("categoryId")));
  if (!id.ok) redirect(adminError("That category does not exist"));

  const used = countUsage("categories", id.data);
  if (used > 0) {
    redirect(adminError(`Category is still used by ${used} item(s) and cannot be deleted`));
  }

  db.prepare("DELETE FROM categories WHERE category_id = ?").run(id.data);
  redirect("/admin?notice=Category deleted");
}

export async function createLocation(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const input = { name: singleLine(formData.get("name")) };
  const result = parse(nameField, input);
  if (!result.ok) return { errors: result.errors, values: input };

  try {
    db.prepare("INSERT INTO locations (location_name) VALUES (?)").run(result.data);
  } catch {
    return { errors: { name: "That location already exists" }, values: input };
  }

  redirect("/admin?notice=Location added");
}

export async function deleteLocation(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = parse(idField("location"), singleLine(formData.get("locationId")));
  if (!id.ok) redirect(adminError("That location does not exist"));

  const used = countUsage("locations", id.data);
  if (used > 0) {
    redirect(adminError(`Location is still used by ${used} item(s) and cannot be deleted`));
  }

  db.prepare("DELETE FROM locations WHERE location_id = ?").run(id.data);
  redirect("/admin?notice=Location deleted");
}

export async function setUserRole(formData: FormData): Promise<void> {
  const admin = await requireAdmin();

  const id = parse(idField("user"), singleLine(formData.get("userId")));
  const role = parse(roleField, singleLine(formData.get("role")));
  if (!id.ok || !role.ok) redirect(adminError("That request is not valid"));

  const target = db
    .prepare("SELECT user_id, role FROM users WHERE user_id = ?")
    .get(id.data) as { user_id: number; role: string } | undefined;
  if (!target) redirect(adminError("That user does not exist"));

  if (target.user_id === admin.userId) {
    redirect(adminError("You cannot change your own role"));
  }
  if (target.role === "admin" && role.data !== "admin" && countOtherAdmins(target.user_id) === 0) {
    redirect(adminError("At least one admin account must remain"));
  }

  db.prepare("UPDATE users SET role = ? WHERE user_id = ?").run(role.data, target.user_id);
  redirect("/admin?notice=Role updated");
}

export async function deleteUser(formData: FormData): Promise<void> {
  const admin = await requireAdmin();

  const id = parse(idField("user"), singleLine(formData.get("userId")));
  if (!id.ok) redirect(adminError("That request is not valid"));

  const target = db
    .prepare("SELECT user_id, role FROM users WHERE user_id = ?")
    .get(id.data) as { user_id: number; role: string } | undefined;
  if (!target) redirect(adminError("That user does not exist"));

  if (target.user_id === admin.userId) {
    redirect(adminError("You cannot delete your own account"));
  }
  if (target.role === "admin" && countOtherAdmins(target.user_id) === 0) {
    redirect(adminError("At least one admin account must remain"));
  }

  const attached = db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM items WHERE reported_by = ?)
            + (SELECT COUNT(*) FROM claims WHERE claimant_id = ?) AS count`,
    )
    .get(target.user_id, target.user_id) as { count: number };

  if (attached.count > 0) {
    redirect(adminError("This account still has reported items or claims attached"));
  }

  db.prepare("DELETE FROM users WHERE user_id = ?").run(target.user_id);
  redirect("/admin?notice=User deleted");
}
