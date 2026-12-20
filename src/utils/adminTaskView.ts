import type { TaskRecord } from "../types/models";

export interface TaskViewOptions {
  search: string;
  column: string;
  priority: string;
  assignee: string;
  sort: string;
}

export const DEFAULT_TASK_VIEW: TaskViewOptions = {
  search: "", column: "", priority: "", assignee: "", sort: "manual",
};

// Literal, case-insensitive matching: punctuation is never interpreted as a regex.
export function taskSearchParts(text: string, search: string) {
  const query = search.trim();
  if (!query) return [{ text, match: false }];
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.split(new RegExp(`(${escaped})`, "gi"))
    .map((part, index) => ({ text: part, match: index % 2 === 1 }));
}

export function getVisibleTasks(tasks: TaskRecord[], options: TaskViewOptions) {
  const query = options.search.trim();
  const priorityRank = { high: 0, medium: 1, low: 2 };
  return tasks.filter((task) => (
    (!query || [task.title, task.description].some((text) =>
      taskSearchParts(text, query).some((part) => part.match))) &&
    (!options.column || task.column === options.column) &&
    (!options.priority || task.priority === options.priority) &&
    (!options.assignee || (options.assignee === "unassigned"
      ? !task.assignedTo?.trim()
      : task.assignedTo?.trim() === options.assignee.slice(5)))
  )).sort((left, right) => {
    switch (options.sort) {
      case "title": return left.title.localeCompare(right.title);
      case "priority": return priorityRank[left.priority] - priorityRank[right.priority];
      case "due": return (left.dueAt?.toMillis() ?? Infinity) - (right.dueAt?.toMillis() ?? Infinity);
      case "updated": return (right.updatedAt?.toMillis() ?? 0) - (left.updatedAt?.toMillis() ?? 0);
      default: return 0;
    }
  });
}
