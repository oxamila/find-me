"use server";

import { redirect } from "next/navigation";
import { requireUser } from "../auth";
import { db } from "../db";
import { idField, messageBody, parse } from "../schemas";
import { paragraph, singleLine } from "../sanitize";

// A message thread belongs to the three people involved in the claim: the
// claimant, the item owner and any admin. Everyone else never sees it.
function canJoinThread(
  userId: number,
  role: string,
  claimantId: number,
  ownerId: number,
): boolean {
  return role === "admin" || userId === claimantId || userId === ownerId;
}

export async function sendMessage(formData: FormData): Promise<void> {
  const user = await requireUser();

  const claimId = parse(idField("claim"), singleLine(formData.get("claimId")));
  if (!claimId.ok) redirect("/items?error=That conversation does not exist");

  const claim = db
    .prepare(
      `SELECT c.claim_id, c.claimant_id, c.item_id, i.reported_by
       FROM claims c
       JOIN items i ON i.item_id = c.item_id
       WHERE c.claim_id = ?`,
    )
    .get(claimId.data) as
    | { claim_id: number; claimant_id: number; item_id: number; reported_by: number }
    | undefined;

  if (!claim) redirect("/items?error=That conversation does not exist");
  if (!canJoinThread(user.userId, user.role, claim.claimant_id, claim.reported_by)) {
    redirect(`/items/${claim.item_id}?error=You are not part of this conversation`);
  }

  const body = parse(messageBody, paragraph(formData.get("body")));
  if (!body.ok) {
    redirect(`/items/${claim.item_id}?error=${encodeURIComponent(body.errors._ ?? "That message is not valid")}`);
  }

  db.prepare("INSERT INTO messages (claim_id, sender_id, body) VALUES (?, ?, ?)").run(
    claim.claim_id,
    user.userId,
    body.data,
  );

  redirect(`/items/${claim.item_id}?notice=Message sent`);
}
