import { onSnapshot, runTransaction } from "firebase/firestore";
import { db } from "../firebase/app";
import { collectionRef, documentRef } from "../firebase/firestore";
import { assertCurrentUserCanAccessAdmin } from "./adminSecurity";

export const DEFAULT_TASK_BOARD = { id: "default", name: "Board 1" };
export const MAX_TASK_BOARDS = 3;
export interface AdminTaskBoard { id: string; name: string }

// Two fixed slots plus the implicit original board enforce the shared limit.
const BOARD_SLOTS = ["board-2", "board-3"];

export function subscribeAdminTaskBoards(
  onBoards: (boards: AdminTaskBoard[]) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(collectionRef<{ name: string }>("task_boards"), (snapshot) => {
    const boards = snapshot.docs
      .filter((entry) => BOARD_SLOTS.includes(entry.id))
      .map((entry) => ({ id: entry.id, name: entry.data().name }))
      .sort((a, b) => a.id.localeCompare(b.id));
    onBoards([DEFAULT_TASK_BOARD, ...boards]);
  }, onError);
}

export async function createAdminTaskBoard(name: string) {
  await assertCurrentUserCanAccessAdmin();
  const trimmedName = name.trim();
  if (!trimmedName || trimmedName.length > 60) {
    throw new Error("Enter a board name between 1 and 60 characters.");
  }
  return runTransaction(db, async (transaction) => {
    const references = BOARD_SLOTS.map((id) => documentRef<{ name: string }>("task_boards", id));
    const snapshots = await Promise.all(references.map((reference) => transaction.get(reference)));
    const available = snapshots.findIndex((snapshot) => !snapshot.exists());
    if (available === -1) throw new Error("You can have up to 3 boards.");
    transaction.set(references[available], { name: trimmedName });
    return { id: BOARD_SLOTS[available], name: trimmedName };
  });
}
