import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_TASK_VIEW, getVisibleTasks, taskSearchParts } from "../src/utils/adminTaskView.ts";

const timestamp = (value) => ({ toMillis: () => value });
const tasks = [
  { id: "a", title: "Zulu keyword", description: "Plain details", column: "todo", priority: "low", assignedTo: null, dueAt: null, updatedAt: timestamp(1) },
  { id: "b", title: "Alpha", description: "Hidden far into details: KEYWORD and C++ [draft].", column: "in_progress", priority: "high", assignedTo: "Laureesh", dueAt: timestamp(20), updatedAt: timestamp(3) },
  { id: "c", title: "Beta", description: "Unrelated", column: "completed", priority: "medium", assignedTo: "Other", dueAt: timestamp(10), updatedAt: timestamp(2) },
];
const ids = (options = {}) => getVisibleTasks(tasks, { ...DEFAULT_TASK_VIEW, ...options }).map((task) => task.id);

test("search includes titles and full details, ignores case and outer whitespace", () => {
  assert.deepEqual(ids({ search: "  keyword  " }), ["a", "b"]);
  assert.deepEqual(ids({ search: "missing" }), []);
  assert.deepEqual(ids({ search: "   " }), ["a", "b", "c"]);
});

test("search and highlighting treat special characters literally", () => {
  for (const query of ["C++", "[draft]", "."]) assert.deepEqual(ids({ search: query }), ["b"]);
  assert.deepEqual(ids({ search: ".*" }), []);
  const parts = taskSearchParts("C++ then c++", "C++");
  assert.deepEqual(parts.filter((part) => part.match).map((part) => part.text), ["C++", "c++"]);
  assert.equal(parts.map((part) => part.text).join(""), "C++ then c++");
  assert.deepEqual(taskSearchParts("<script>alert(1)</script>", "<script>")
    .filter((part) => part.match).map((part) => part.text), ["<script>"]);
});

test("search requires every term and supports quoted phrases", () => {
  const searchTasks = [
    { id: "match", title: "Claude support", description: "Who: Claude\nCategory: Website · Ops", column: "todo", priority: "low" },
    { id: "one-term", title: "Claude support", description: "Who: Claude\nCategory: Internal", column: "todo", priority: "low" },
    { id: "other-term", title: "Website support", description: "Who: Both\nCategory: Website · Ops", column: "todo", priority: "low" },
  ];
  const searchIds = (search) => getVisibleTasks(searchTasks, { ...DEFAULT_TASK_VIEW, search }).map((task) => task.id);

  assert.deepEqual(searchIds('Who: Claude, "Website ·"'), ["match"]);
  assert.deepEqual(searchIds("Who: Claude Website"), ["match"]);
  assert.deepEqual(searchIds('"Who: Claude" "Website ·"'), ["match"]);
});

test("search combines with column, priority, and assignee filters", () => {
  assert.deepEqual(ids({ search: "keyword", column: "in_progress", priority: "high", assignee: "name:Laureesh" }), ["b"]);
  assert.deepEqual(ids({ search: "keyword", priority: "medium" }), []);
  assert.deepEqual(ids({ assignee: "unassigned" }), ["a"]);
});

test("sorts visible tasks without mutating saved order, with undated tasks last", () => {
  assert.deepEqual(ids({ sort: "title" }), ["b", "c", "a"]);
  assert.deepEqual(ids({ sort: "priority" }), ["b", "c", "a"]);
  assert.deepEqual(ids({ sort: "due" }), ["c", "b", "a"]);
  assert.deepEqual(ids({ sort: "updated" }), ["b", "c", "a"]);
  assert.deepEqual(ids({ search: "keyword", sort: "due" }), ["b", "a"]);
  assert.deepEqual(ids(), ["a", "b", "c"]);
});
