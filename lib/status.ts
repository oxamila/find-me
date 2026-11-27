import { db } from "./db";
import type { ItemStatus } from "./types";

// Every status change is recorded so the item page can show its history.
export function applyStatus(itemId: number, from: ItemStatus, to: ItemStatus): void {
  db.prepare("UPDATE items SET status = ? WHERE item_id = ?").run(to, itemId);
  db.prepare(
    "INSERT INTO status_log (item_id, old_status, new_status) VALUES (?, ?, ?)",
  ).run(itemId, from, to);
}
