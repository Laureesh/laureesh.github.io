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

function getTaskSearchTerms(search: string) {
  const terms: string[] = [];
  const termPattern = /"([^"]+)"|([^,\s]+)/g;
  let match = termPattern.exec(search);

  while (match) {
    const term = (match[1] ?? match[2]).trim();
    if (term) terms.push(term);
    match = termPattern.exec(search);
  }

  return terms;
}

// Literal, case-insensitive matching: punctuation is never interpreted as a regex.
export function taskSearchParts(text: string, search: string) {
  const terms = getTaskSearchTerms(search);
  if (!terms.length) return [{ text, match: false }];
  const escapedTerms = terms
    .sort((left, right) => right.length - left.length)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return text.split(new RegExp(`(${escapedTerms.join("|")})`, "gi"))
    .map((part, index) => ({ text: part, match: index % 2 === 1 }));
}

export function getVisibleTasks(tasks: TaskRecord[], options: TaskViewOptions) {
  const searchTerms = getTaskSearchTerms(options.search).map((term) => term.toLowerCase());
  const priorityRank = { high: 0, medium: 1, low: 2 };
  return tasks.filter((task) => (
    (!searchTerms.length || searchTerms.every((term) =>
      [task.title, task.description].some((text) => text.toLowerCase().includes(term)))) &&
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
