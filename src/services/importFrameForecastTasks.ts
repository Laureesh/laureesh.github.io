import { getDocs, query, runTransaction, where } from "firebase/firestore";
import { db } from "../firebase/app";
import { documentRef, timestampNow } from "../firebase/firestore";
import { assertCurrentUserCanAccessAdmin } from "./adminSecurity";
import { taskDocument, tasksCollection } from "./collections";
import type { TaskColumn, TaskPriority } from "../types/models";
import items from "../data/frameForecastTasks.json";

export const FRAMEFORECAST_TASK_COUNT = items.length;

export async function importFrameForecastTasks(boardId: string) {
  const { currentUser } = await assertCurrentUserCanAccessAdmin();
  const existing = await getDocs(query(tasksCollection(), where("boardId", "==", boardId)));
  const references = items.map((item) => taskDocument(`frameforecast-2026-12-20-${boardId}-${item.sourceId}`));
  const targetIds = new Set(references.map((reference) => reference.id));
  const obsolete = existing.docs.filter((entry) => !targetIds.has(entry.id));
  if (references.length + obsolete.length > 500) {
    throw new Error("This board is too large to replace in one operation. No tasks were changed.");
  }
  return runTransaction(db, async (transaction) => {
    const board = await transaction.get(documentRef<{ name: string }>("task_boards", boardId));
    if (!board.exists() || board.data().name.trim().toLowerCase() !== "frameforecast") {
      throw new Error("Select the FrameForecast board before replacing tasks.");
    }
    const snapshots = await Promise.all(references.map((reference) => transaction.get(reference)));
    const obsoleteSnapshots = await Promise.all(obsolete.map((entry) => transaction.get(entry.ref)));
    const now = timestampNow();
    items.forEach((item, index) => {
      const previous = snapshots[index].data();
      if (previous && previous.boardId !== boardId) {
        throw new Error("A roadmap card belongs to another board. No tasks were changed.");
      }
      transaction.set(references[index], {
        boardId,
        title: item.title,
        description: item.description,
        column: item.column as TaskColumn,
        priority: item.priority as TaskPriority,
        assignedTo: null,
        dueAt: null,
        order: index,
        createdBy: previous?.createdBy ?? currentUser.uid,
        createdAt: previous?.createdAt ?? now,
        updatedAt: now,
      });
    });
    obsoleteSnapshots.forEach((snapshot) => {
      if (snapshot.exists() && snapshot.data().boardId === boardId) {
        transaction.delete(snapshot.ref);
      }
    });
    return items.length;
  });
}
