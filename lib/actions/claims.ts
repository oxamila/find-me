"use server";

import { redirect } from "next/navigation";
import { requireUser } from "../auth";
import { getQuestionsForItem, getItem } from "../data";
import { db } from "../db";
import { claimSchema, decisionField, idField, parse } from "../schemas";
import { paragraph, singleLine } from "../sanitize";
import { applyStatus } from "../status";
import type { ActionState, ClaimStatus, ItemStatus } from "../types";

export async function createClaim(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const itemId = parse(idField("item"), singleLine(formData.get("itemId")));
  if (!itemId.ok) {
    return { errors: { _: "That item does not exist" }, values: {} };
  }

  const item = getItem(itemId.data);
  if (!item) return { errors: { _: "That item does not exist" }, values: {} };
  if (item.reporterId === user.userId) {
    return { errors: { _: "You cannot claim an item that you reported" }, values: {} };
  }
  if (item.status !== "open") {
    return { errors: { _: "This item is no longer open for claims" }, values: {} };
  }

  const existing = db
    .prepare(
      "SELECT claim_status FROM claims WHERE item_id = ? AND claimant_id = ?",
    )
    .get(item.id, user.userId) as { claim_status: ClaimStatus } | undefined;

  if (existing && existing.claim_status === "pending") {
    return {
      errors: { _: "You already have a claim waiting on this item" },
      values: {},
    };
  }

  // Items with verification questions: one answer per question, posted as
  // answer-<questionId>. Items without: the general proof answer.
  const questions = getQuestionsForItem(item.id);
  const values: Record<string, string> = {};
  const answers: { questionId: number | null; answer: string }[] = [];
  const errors: Record<string, string> = {};

  if (questions.length > 0) {
    for (const question of questions) {
      const answer = paragraph(formData.get(`answer-${question.questionId}`));
      values[`answer-${question.questionId}`] = answer;
      const parsed = parse(claimSchema, { proofAnswer: answer });
      if (!parsed.ok) {
        errors[`answer-${question.questionId}`] =
          parsed.errors.proofAnswer ?? "This answer is required";
        continue;
      }
      answers.push({ questionId: question.questionId, answer: parsed.data.proofAnswer });
    }
    if (Object.keys(errors).length > 0) return { errors, values };
  } else {
    const input = { proofAnswer: paragraph(formData.get("proofAnswer")) };
    const parsed = parse(claimSchema, input);
    if (!parsed.ok) return { errors: parsed.errors, values: input };
    answers.push({ questionId: null, answer: parsed.data.proofAnswer });
    Object.assign(values, input);
  }

  const insertClaim = db.prepare(
    "INSERT INTO claims (item_id, claimant_id) VALUES (?, ?)",
  );
  const insertAnswer = db.prepare(
    "INSERT INTO claim_answers (claim_id, question_id, answer) VALUES (?, ?, ?)",
  );

  db.transaction(() => {
    const claimId = Number(
      insertClaim.run(item.id, user.userId).lastInsertRowid,
    );
    for (const entry of answers) {
      insertAnswer.run(claimId, entry.questionId, entry.answer);
    }
  })();

  redirect(`/items/${item.id}?notice=Your claim has been sent to the owner`);
}

export async function decideClaim(formData: FormData): Promise<void> {
  const user = await requireUser();

  const claimId = parse(idField("claim"), singleLine(formData.get("claimId")));
  const decision = parse(decisionField, singleLine(formData.get("decision")));
  if (!claimId.ok || !decision.ok) {
    redirect("/items?error=That request is not valid");
  }

  const row = db
    .prepare(
      `SELECT c.claim_id, c.item_id, c.claim_status, i.reported_by, i.status
       FROM claims c
       JOIN items i ON i.item_id = c.item_id
       WHERE c.claim_id = ?`,
    )
    .get(claimId.data) as
    | {
        claim_id: number;
        item_id: number;
        claim_status: ClaimStatus;
        reported_by: number;
        status: ItemStatus;
      }
    | undefined;

  if (!row) redirect("/items?error=That claim does not exist");
  if (user.role !== "admin" && row.reported_by !== user.userId) {
    redirect(`/items/${row.item_id}?error=Only the item owner can review claims`);
  }
  if (row.claim_status !== "pending") {
    redirect(`/items/${row.item_id}?notice=This claim was already ${row.claim_status}`);
  }

  db.prepare("UPDATE claims SET claim_status = ? WHERE claim_id = ?").run(
    decision.data,
    row.claim_id,
  );

  if (decision.data === "approved") {
    db.prepare(
      `UPDATE claims SET claim_status = 'rejected'
       WHERE item_id = ? AND claim_id <> ? AND claim_status = 'pending'`,
    ).run(row.item_id, row.claim_id);

    if (row.status === "open") applyStatus(row.item_id, "open", "claimed");
  }

  redirect(`/items/${row.item_id}?notice=Claim ${decision.data}`);
}
