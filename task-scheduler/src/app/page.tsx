"use client";

import { useState } from "react";
import { Toaster } from "react-hot-toast";
import { INITIAL_TASKS } from "@/assets/tasks";
import TaskTable from "@/components/module/TaskTable";
import TopBar from "@/components/templates/TopBar";
import type { Filters, Task } from "@/types/task";
import {
  calculateTimeline,
  filterTasks,
  reorderTask,
  toTaskMap,
} from "@/utils/schedule";

const DEFAULT_FILTERS: Filters = {
  workshop: "all",
  status: "all",
};

const INITIAL_ORDER = INITIAL_TASKS.map((task) => task.id);
const TASK_MAP = toTaskMap(INITIAL_TASKS);
const WORKSHOPS = Array.from(
  new Set(INITIAL_TASKS.map((task) => task.workshop)),
);

export default function Page() {
  const [order, setOrder] = useState<number[]>(INITIAL_ORDER);
  const [history, setHistory] = useState<number[][]>([]);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);

  const visibleTasks = filterTasks(order, TASK_MAP, filters);
  const timeline = calculateTimeline(order, TASK_MAP);

  const handleMove = (source: Task, target: Task) => {
    const result = reorderTask(order, source.id, target.id, TASK_MAP);
    if (result.ok && source.id !== target.id) {
      setHistory((prev) => [...prev, order]);
      setOrder(result.order);
    }
    return result;
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    setOrder(history[history.length - 1]);
    setHistory((prev) => prev.slice(0, -1));
  };

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  const handleReset = () => {
    setOrder(INITIAL_ORDER);
    setHistory([]);
    setFilters(DEFAULT_FILTERS);
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-6">
      <Toaster position="bottom-right" />

      <TopBar
        filters={filters}
        workshops={WORKSHOPS}
        canUndo={history.length > 0}
        undoCount={history.length}
        onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
        onClear={resetFilters}
        onUndo={handleUndo}
        onReset={handleReset}
      />

      <TaskTable
        data={visibleTasks}
        timeline={timeline}
        onRowMove={handleMove}
      />
    </main>
  );
}
