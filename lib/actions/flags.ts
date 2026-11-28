"use server";

import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "../auth";
import { db } from "../db";
import { flagReason, idField, parse } from "../schemas";
import { paragraph, singleLine } from "../sanitize";

// Reports a suspicious listing (claimId empty) or a suspicious claim.
// One open report per reporter per target, so the admin queue stays readable.
export async function createFlag(formData: FormData): Promise<void> {
  const user = await requireUser();

  const itemId = parse(idField("item"), singleLine(formData.get("itemId")));
  if (!itemId.ok) redirect("/items?error=That item does not exist");

  const claimField = singleLine(formData.get("claimId"));
  const claimId =
    claimField === "" ? null : parse(idField("claim"), claimField);
  if (claimId && !claimId.ok) redirect("/items?error=That claim does not exist");

  const reason = parse(flagReason, paragraph(formData.get("reason")));
  if (!reason.ok) {
    redirect(
      `/items/${itemId.data}?error=${encodeURIComponent(reason.errors._ ?? "Describe what looks wrong")}`,
    );
  }

  const item = db
    .prepare("SELECT item_id, reported_by FROM items WHERE item_id = ?")
    .get(itemId.data) as { item_id: number; reported_by: number } | undefined;
  if (!item) redirect("/items?error=That item does not exist");

  // The listing itself can only be reported by someone else. A claim on your own
  // listing is a different target — the owner may still report a suspicious claimant.
  if (!claimId && item.reported_by === user.userId) {
    redirect(`/items/${item.item_id}?error=You cannot report your own listing`);
  }

  if (claimId) {
    const claim = db
      .prepare("SELECT claim_id, claimant_id FROM claims WHERE claim_id = ? AND item_id = ?")
      .get(claimId.data, item.item_id) as
      | { claim_id: number; claimant_id: number }
      | undefined;
    if (!claim) redirect(`/items/${item.item_id}?error=That claim does not exist`);
    if (claim.claimant_id === user.userId) {
      redirect(`/items/${item.item_id}?error=You cannot report your own claim`);
    }
  }

  const targetClaimId = claimId ? claimId.data : null;
  // `IS` instead of `=` so a listing report (claim_id NULL) still matches.
  const existing = db
    .prepare(
      `SELECT flag_id FROM flags
       WHERE item_id = ? AND reporter_id = ? AND status = 'open' AND claim_id IS ?`,
    )
    .get(item.item_id, user.userId, targetClaimId) as { flag_id: number } | undefined;

  if (existing) {
    redirect(`/items/${item.item_id}?notice=You already reported this, an admin is reviewing it`);
  }

  db.prepare(
    "INSERT INTO flags (item_id, claim_id, reporter_id, reason) VALUES (?, ?, ?, ?)",
  ).run(item.item_id, targetClaimId, user.userId, reason.data);

  redirect(`/items/${item.item_id}?notice=Report sent to the admins. Thank you.`);
}

export async function resolveFlag(formData: FormData): Promise<void> {
  await requireAdmin();

  const flagId = parse(idField("report"), singleLine(formData.get("flagId")));
  if (!flagId.ok) redirect("/admin?error=That report does not exist");

  const info = db
    .prepare("UPDATE flags SET status = 'reviewed' WHERE flag_id = ? AND status = 'open'")
    .run(flagId.data);

  if (info.changes === 0) {
    redirect("/admin?notice=That report was already reviewed");
  }
  redirect("/admin?notice=Report marked as reviewed");
}
