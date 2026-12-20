import { runTransaction } from "firebase/firestore";
import { db } from "../firebase/app";
import { documentRef, timestampNow } from "../firebase/firestore";
import { assertCurrentUserCanAccessAdmin } from "./adminSecurity";
import { taskDocument } from "./collections";
import items from "../data/frameForecastTasks.json";

export async function importFrameForecastTasks(boardId: string, startOrder: number) {
  const { currentUser } = await assertCurrentUserCanAccessAdmin();
  return runTransaction(db, async (transaction) => {
    const board = await transaction.get(documentRef<{ name: string }>("task_boards", boardId));
    if (!board.exists() || board.data().name.trim().toLowerCase() !== "frameforecast") {
      throw new Error("Select the FrameForecast board before importing.");
    }
    const references = items.map((item) => taskDocument(`frameforecast-2026-12-20-${boardId}-${item.sourceId}`));
    const snapshots = await Promise.all(references.map((reference) => transaction.get(reference)));
    const now = timestampNow();
    let imported = 0;
    items.forEach((item, index) => {
      if (snapshots[index].exists()) return;
      transaction.set(references[index], {
        boardId,
        title: item.title,
        description: item.description,
        column: item.column as "todo" | "in_progress" | "completed",
        priority: item.priority as "high" | "medium",
        assignedTo: null,
        dueAt: null,
        order: startOrder + index,
        createdBy: currentUser.uid,
        createdAt: now,
        updatedAt: now,
      });
      imported += 1;
    });
    return imported;
  });
}
